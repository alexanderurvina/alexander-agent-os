/**
 * Alexander Agent OS v3.0 — Brazo Ejecutor Determinista (C01, C02, C05)
 * Archivo: Executor.gs
 */

var OS_EXECUTOR = (function () {
  function executeOperation(req, payload) {
    var result = {};
    var marker = 'idempotency_key=' + req.idempotency_key + ';request_id=' + req.request_id;

    switch (req.operation) {
      case 'CREATE_DOC': {
        var journal = OS_RECONCILE.reserveCreation(req);
        var doc = DocumentApp.create(journal);
        OS_RECONCILE.recordCreatedId(journal, doc.getId());
        var docBody = doc.getBody();
        docBody.setText(payload.content);
        doc.saveAndClose();

        var docFile = DriveApp.getFileById(doc.getId());
        var destFolder = DriveApp.getFolderById(payload.parentFolderId);
        docFile.moveTo(destFolder);
        docFile.setDescription(journal);
        docFile.setName(payload.title);

        // Verificacion post-escritura
        var verifiedDoc = DocumentApp.openById(doc.getId());
        result = {
          fileId: doc.getId(),
          url: verifiedDoc.getUrl(),
          verifiedLength: verifiedDoc.getBody().getText().length
        };
        break;
      }

      case 'CREATE_SHEET': {
        var journal = OS_RECONCILE.reserveCreation(req);
        var ss = SpreadsheetApp.create(journal);
        OS_RECONCILE.recordCreatedId(journal, ss.getId());
        var sheet = ss.getSheets()[0];
        sheet.setName(payload.tabName);
        var safeHeaders = OS_SECURITY.sanitizeMatrix([payload.headers]);
        sheet.getRange(1, 1, 1, safeHeaders[0].length).setNumberFormat('@').setValues(safeHeaders);

        SpreadsheetApp.flush();
        var ssFile = DriveApp.getFileById(ss.getId());
        ssFile.moveTo(DriveApp.getFolderById(payload.parentFolderId));
        ssFile.setDescription(journal);
        ssFile.setName(payload.title);

        result = {
          fileId: ss.getId(),
          url: ss.getUrl(),
          tabName: payload.tabName
        };
        break;
      }

      case 'APPEND_ROWS': {
        var targetSs = SpreadsheetApp.openById(req.target_id);
        var targetSheet = targetSs.getSheetByName(payload.sheetName);
        if (!targetSheet) {
          throw new Error('Pestana no encontrada: ' + payload.sheetName);
        }
        var safeRows = OS_SECURITY.sanitizeMatrix(payload.rows);
        var startRow = targetSheet.getLastRow() + 1;
        var numRows = safeRows.length;
        var numCols = safeRows[0].length;
        var writeRange = targetSheet.getRange(startRow, 1, numRows, numCols);
        writeRange.setNumberFormat('@');
        writeRange.setValues(safeRows);

        // Verificacion post-escritura
        var readBack = targetSheet.getRange(startRow, 1, numRows, numCols).getValues();
        if (readBack.length !== numRows) {
          throw new Error('Verificacion post-escritura fallo: conteo de filas no coincide.');
        }
        result = {
          spreadsheetId: req.target_id,
          sheetName: payload.sheetName,
          startRow: startRow,
          appendedRows: numRows
        };
        break;
      }

      case 'UPDATE_RANGE': {
        var uSs = SpreadsheetApp.openById(req.target_id);
        var uSheet = uSs.getSheetByName(payload.sheetName);
        if (!uSheet) {
          throw new Error('Pestana no encontrada: ' + payload.sheetName);
        }
        checkExpectedVersion(req.target_id, req.expected_version);
        var safeVals = OS_SECURITY.sanitizeMatrix(payload.values);
        var r = uSheet.getRange(payload.a1Range);
        if (r.getRow() < 2) {
          throw new Error('No se permite sobrescribir fila 1 de encabezados.');
        }
        if (r.getNumRows() !== safeVals.length || r.getNumColumns() !== safeVals[0].length) {
          throw new Error('Dimensiones de a1Range no coinciden con values.');
        }
        r.setNumberFormat('@');
        r.setValues(safeVals);
        result = {
          spreadsheetId: req.target_id,
          sheetName: payload.sheetName,
          a1Range: payload.a1Range,
          updatedCells: r.getNumRows() * r.getNumColumns()
        };
        break;
      }

      case 'UPDATE_DOC': {
        checkExpectedVersion(req.target_id, req.expected_version);
        var uDoc = DocumentApp.openById(req.target_id);
        var body = uDoc.getBody();
        if (payload.mode === 'APPEND_SECTION') {
          if (payload.heading) {
            body.appendParagraph(payload.heading).setHeading(DocumentApp.ParagraphHeading.HEADING2);
          }
          body.appendParagraph(payload.content);
        } else {
          // REPLACE_SECTION conservador por encabezado exacto
          var found = false;
          var numChildren = body.getNumChildren();
          for (var i = 0; i < numChildren; i++) {
            var child = body.getChild(i);
            if (child.getType() === DocumentApp.ElementType.PARAGRAPH &&
                child.asParagraph().getText().trim() === (payload.heading || '').trim()) {
              if (i + 1 < numChildren && body.getChild(i + 1).getType() === DocumentApp.ElementType.PARAGRAPH) {
                body.getChild(i + 1).asParagraph().setText(payload.content);
                found = true;
                break;
              }
            }
          }
          if (!found) {
            throw new Error('Encabezado objetivo no encontrado para REPLACE_SECTION.');
          }
        }
        uDoc.saveAndClose();
        result = { docId: req.target_id, mode: payload.mode, updatedAt: new Date().toISOString() };
        break;
      }

      case 'COPY_FILE': {
        var src = DriveApp.getFileById(req.target_id);
        var copy = src.makeCopy(payload.newTitle, DriveApp.getFolderById(payload.destFolderId));
        copy.setDescription(marker);
        result = { fileId: copy.getId(), url: copy.getUrl(), name: copy.getName() };
        break;
      }

      case 'RENAME_FILE': {
        checkExpectedVersion(req.target_id, req.expected_version);
        var rFile = DriveApp.getFileById(req.target_id);
        rFile.setName(payload.newName);
        result = { fileId: req.target_id, newName: rFile.getName() };
        break;
      }

      case 'MOVE_FILE': {
        checkExpectedVersion(req.target_id, req.expected_version);
        var mFile = DriveApp.getFileById(req.target_id);
        var dest = DriveApp.getFolderById(payload.toFolderId);
        mFile.moveTo(dest);
        result = { fileId: req.target_id, toFolderId: payload.toFolderId };
        break;
      }
    }

    return result;
  }

  function checkExpectedVersion(fileId, expectedVersion) {
    if (!expectedVersion) return;
    var f = DriveApp.getFileById(fileId);
    var actual = f.getLastUpdated().toISOString();
    if (actual !== String(expectedVersion)) {
      throw new Error('VERSION_CONFLICT: expected=' + expectedVersion + ' actual=' + actual);
    }
  }

  return {
    executeOperation: executeOperation
  };
})();
