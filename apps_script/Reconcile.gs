/**
 * Alexander Agent OS v3.0 — Reconciliación Post-Interrupción e Idempotencia (C05)
 * Archivo: Reconcile.gs
 *
 * Antes de reintentar una fila cuya ejecucion quedo en RUNNING con lease vencido,
 * verifica el estado real observado en Drive/Sheets/Docs.
 */

var OS_RECONCILE = (function () {
  function findCreatedFileByIdempotency(folderId, idempotencyKey) {
    var folder = DriveApp.getFolderById(folderId);
    var files = folder.getFiles();
    while (files.hasNext()) {
      var f = files.next();
      var desc = f.getDescription() || '';
      if (desc.indexOf('idempotency_key=' + idempotencyKey) !== -1) {
        return f;
      }
    }
    return null;
  }

  function creationJournalKey(req) {
    return 'AAOS_CREATE_' + OS_SECURITY.sha256Hex(String(req.idempotency_key));
  }

  function reserveCreation(req) {
    if (!String(req.idempotency_key || '').trim()) {
      throw new Error('Se requiere idempotency_key para crear documentos u hojas.');
    }
    var journal = creationJournalKey(req);
    var props = PropertiesService.getScriptProperties();
    if (props.getProperty(journal)) {
      throw new Error('La creacion ya fue reservada y requiere reconciliacion.');
    }
    props.setProperty(journal, JSON.stringify({ hash: req.payload_sha256 }));
    return journal;
  }

  function recordCreatedId(journal, fileId) {
    var props = PropertiesService.getScriptProperties();
    var entry = JSON.parse(props.getProperty(journal));
    entry.fileId = fileId;
    props.setProperty(journal, JSON.stringify(entry));
  }

  function recoverCreation(req, payload) {
    var journal = creationJournalKey(req);
    var stored = PropertiesService.getScriptProperties().getProperty(journal);
    var entry = stored ? JSON.parse(stored) : {};
    var result = { state: 'RECONCILIATION_REQUIRED', note: 'Creacion incierta; verificar antes de repetir.' };
    if (!stored || entry.hash !== req.payload_sha256) return result;

    var file;
    if (entry.fileId) {
      try {
        file = DriveApp.getFileById(entry.fileId);
      } catch (error) {
        result.resultJson = JSON.stringify({ fileId: entry.fileId });
        return result;
      }
    } else {
      var pending = DriveApp.getFilesByName(journal);
      if (!pending.hasNext()) return result;
      file = pending.next();
      if (pending.hasNext()) {
        result.note = 'Mas de un recurso tiene el identificador provisional.';
        return result;
      }
    }

    result.resultJson = JSON.stringify({ fileId: file.getId(), url: file.getUrl() });
    var parents = file.getParents();
    while (parents.hasNext()) {
      if (parents.next().getId() === payload.parentFolderId &&
          !file.isTrashed() && file.getDescription() === journal &&
          file.getName() === payload.title) {
        result.state = 'RECONCILED';
        result.note = 'Recurso finalizado encontrado por el registro persistente.';
        return result;
      }
    }
    result.note = 'Recurso localizado; verificar contenido y destino antes de completar.';
    return result;
  }

  function rowFingerprint(row) {
    var normalized = [];
    for (var i = 0; i < row.length; i++) {
      normalized.push(String(OS_SECURITY.sanitizeCellValue(row[i])));
    }
    return OS_SECURITY.sha256Hex(normalized.join('|'));
  }

  function tailContainsRows(sheet, expectedRows) {
    var lastRow = sheet.getLastRow();
    if (lastRow < expectedRows.length) return false;
    var startRow = Math.max(1, lastRow - expectedRows.length - 5);
    var numRows = lastRow - startRow + 1;
    var numCols = Math.max(1, sheet.getLastColumn());
    var tailValues = sheet.getRange(startRow, 1, numRows, numCols).getValues();

    var tailHashes = {};
    for (var i = 0; i < tailValues.length; i++) {
      var trimmed = tailValues[i].slice(0, expectedRows[0].length);
      tailHashes[rowFingerprint(trimmed)] = true;
    }

    var foundCount = 0;
    for (var j = 0; j < expectedRows.length; j++) {
      if (tailHashes[rowFingerprint(expectedRows[j])]) {
        foundCount++;
      }
    }
    if (foundCount === expectedRows.length) return 'ALL_PRESENT';
    if (foundCount > 0) return 'PARTIAL';
    return 'NONE';
  }

  /**
   * Intenta reconciliar una solicitud en RUNNING con lease expirado.
   * Retorna: { state: 'RECONCILED'|'RETRY_PENDING'|'RECONCILIATION_REQUIRED', resultJson?: string, note: string }
   */
  function reconcileInterruptedRequest(req, payload) {
    switch (req.operation) {
      case 'CREATE_DOC':
      case 'CREATE_SHEET':
        return recoverCreation(req, payload);

      case 'COPY_FILE': {
        var existingCopy = findCreatedFileByIdempotency(payload.destFolderId, req.idempotency_key);
        if (existingCopy) {
          return {
            state: 'RECONCILED',
            resultJson: JSON.stringify({ fileId: existingCopy.getId(), url: existingCopy.getUrl(), reconciled: true }),
            note: 'Copia existente encontrada por idempotency_key.'
          };
        }
        return { state: 'RETRY_PENDING', note: 'Copia no encontrada en destino; seguro reintentar.' };
      }

      case 'APPEND_ROWS': {
        var ss = SpreadsheetApp.openById(req.target_id);
        var sheet = ss.getSheetByName(payload.sheetName);
        if (!sheet) {
          return { state: 'RECONCILIATION_REQUIRED', note: 'Pestana destino no encontrada durante reconciliacion.' };
        }
        var status = tailContainsRows(sheet, payload.rows);
        if (status === 'ALL_PRESENT') {
          return {
            state: 'RECONCILED',
            resultJson: JSON.stringify({ appended: payload.rows.length, reconciled: true }),
            note: 'Todas las filas ya estaban presentes en la cola de la hoja.'
          };
        }
        if (status === 'PARTIAL') {
          return {
            state: 'RECONCILIATION_REQUIRED',
            note: 'Coincidencia parcial de filas en destino; intervencion humana requerida para evitar duplicados.'
          };
        }
        return { state: 'RECONCILIATION_REQUIRED', note: 'La busqueda de filas es parcial; verificar destino antes de reintentar.' };
      }

      case 'RENAME_FILE': {
        var file = DriveApp.getFileById(req.target_id);
        if (file.getName() === payload.newName) {
          return {
            state: 'RECONCILED',
            resultJson: JSON.stringify({ fileId: req.target_id, newName: payload.newName, reconciled: true }),
            note: 'El archivo ya tiene el nombre esperado.'
          };
        }
        return { state: 'RETRY_PENDING', note: 'Nombre aun no cambiado; seguro reintentar.' };
      }

      case 'MOVE_FILE': {
        var mFile = DriveApp.getFileById(req.target_id);
        var parents = mFile.getParents();
        var inDest = false;
        while (parents.hasNext()) {
          if (parents.next().getId() === payload.toFolderId) inDest = true;
        }
        if (inDest) {
          return {
            state: 'RECONCILED',
            resultJson: JSON.stringify({ fileId: req.target_id, toFolderId: payload.toFolderId, reconciled: true }),
            note: 'El archivo ya reside en la carpeta destino.'
          };
        }
        return { state: 'RETRY_PENDING', note: 'Archivo aun no movido; seguro reintentar.' };
      }

      case 'UPDATE_RANGE':
      case 'UPDATE_DOC':
        // Sin estado previo exacto garantizado si cambio por fuera: exigir reconciliacion si version cambio
        return {
          state: 'RECONCILIATION_REQUIRED',
          note: 'Operacion de actualizacion in-place interrumpida; verificar destino antes de reintentar.'
        };
    }
    return { state: 'RECONCILIATION_REQUIRED', note: 'Operacion sin estrategia de reconciliacion automatica.' };
  }

  return {
    reserveCreation: reserveCreation,
    recordCreatedId: recordCreatedId,
    reconcileInterruptedRequest: reconcileInterruptedRequest,
    rowFingerprint: rowFingerprint
  };
})();
