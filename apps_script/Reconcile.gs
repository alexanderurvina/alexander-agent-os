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
      case 'CREATE_SHEET': {
        var existing = findCreatedFileByIdempotency(payload.parentFolderId, req.idempotency_key);
        if (existing) {
          return {
            state: 'RECONCILED',
            resultJson: JSON.stringify({ fileId: existing.getId(), url: existing.getUrl(), reconciled: true }),
            note: 'Archivo existente encontrado por idempotency_key tras interrupcion.'
          };
        }
        return { state: 'RETRY_PENDING', note: 'Archivo no encontrado en destino; seguro reintentar.' };
      }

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
        return { state: 'RETRY_PENDING', note: 'Filas no encontradas en cola de hoja; seguro reintentar.' };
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
    reconcileInterruptedRequest: reconcileInterruptedRequest,
    rowFingerprint: rowFingerprint
  };
})();
