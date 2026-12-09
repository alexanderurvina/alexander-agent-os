/**
 * Alexander Agent OS v3.0 — Seguridad, Políticas y Cadena de Auditoría (C01, C02)
 * Archivo: Security.gs
 *
 * REGLA CRÍTICA:
 * - La configuración autoritativa vive EXCLUSIVAMENTE en PropertiesService.getScriptProperties().
 * - Jamás leer permisos, allowlists ni estados de aprobación desde Google Sheets.
 */

var OS_SECURITY = (function () {
  var ALLOWED_OPERATIONS = {
    CREATE_DOC: true,
    CREATE_SHEET: true,
    APPEND_ROWS: true,
    UPDATE_RANGE: true,
    UPDATE_DOC: true,
    COPY_FILE: true,
    RENAME_FILE: true,
    MOVE_FILE: true
  };

  var SENSITIVE_OPERATIONS = {
    RENAME_FILE: true,
    MOVE_FILE: true
  };

  var SECRET_PATTERNS = [
    /\bsk-[a-zA-Z0-9_-]{16,}/,
    /\bsk-ant-[a-zA-Z0-9_-]{12,}/,
    /\bAIza[0-9A-Za-z_-]{20,}/,
    /\bya29\.[0-9A-Za-z_.-]{20,}/,
    /Bearer\s+[A-Za-z0-9\-._~+/]+=*/i,
    /-----BEGIN\s+(RSA|EC|OPENSSH|PRIVATE)\s+KEY-----/
  ];

  function getProps() {
    return PropertiesService.getScriptProperties();
  }

  function isSystemPaused() {
    return getProps().getProperty('SYSTEM_PAUSED') === 'TRUE';
  }

  function getAllowlist(propKey) {
    var raw = getProps().getProperty(propKey);
    if (!raw) return Object.create(null);
    var arr = JSON.parse(raw);
    var map = Object.create(null);
    for (var i = 0; i < arr.length; i++) {
      map[String(arr[i])] = true;
    }
    return map;
  }

  function containsSecret(str) {
    if (typeof str !== 'string') return false;
    for (var i = 0; i < SECRET_PATTERNS.length; i++) {
      if (SECRET_PATTERNS[i].test(str)) {
        return true;
      }
    }
    return false;
  }

  function sha256Hex(text) {
    var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8);
    var hex = [];
    for (var i = 0; i < digest.length; i++) {
      var b = digest[i];
      if (b < 0) b += 256;
      var s = b.toString(16);
      hex.push(s.length === 1 ? '0' + s : s);
    }
    return hex.join('');
  }

  function computePayloadHash(operation, targetId, payloadJson) {
    return sha256Hex(String(operation) + '|' + String(targetId) + '|' + String(payloadJson));
  }

  /**
   * Sanitiza valores de celda contra Formula Injection (=, +, -, @, \t, \r).
   */
  function sanitizeCellValue(val) {
    if (val === null || val === undefined) return '';
    if (typeof val === 'number' || typeof val === 'boolean') return val;
    var s = String(val);
    if (s.length > 0 && /^[=+\-@\t\r]/.test(s)) {
      return "'" + s;
    }
    return s;
  }

  function sanitizeMatrix(matrix) {
    var out = [];
    for (var r = 0; r < matrix.length; r++) {
      var row = [];
      for (var c = 0; c < matrix[r].length; c++) {
        row.push(sanitizeCellValue(matrix[r][c]));
      }
      out.push(row);
    }
    return out;
  }

  function validateClosedKeys(obj, requiredKeys, optionalKeys) {
    var allowed = Object.create(null);
    var i;
    for (i = 0; i < requiredKeys.length; i++) {
      var rk = requiredKeys[i];
      if (!Object.prototype.hasOwnProperty.call(obj, rk)) {
        return 'Falta clave obligatoria en payload: ' + rk;
      }
      allowed[rk] = true;
    }
    for (i = 0; i < optionalKeys.length; i++) {
      allowed[optionalKeys[i]] = true;
    }
    var keys = Object.keys(obj);
    for (i = 0; i < keys.length; i++) {
      if (!allowed[keys[i]]) {
        return 'Clave inesperada en payload: ' + keys[i];
      }
    }
    return null;
  }

  function validateRequest(req) {
    if (!Object.prototype.hasOwnProperty.call(ALLOWED_OPERATIONS, req.operation)) {
      return { ok: false, code: 'UNKNOWN_OPERATION', message: 'Operacion no permitida: ' + req.operation };
    }
    if (containsSecret(req.payload_json) || containsSecret(req.reason)) {
      return { ok: false, code: 'CREDENTIAL_DETECTED', message: 'Contenido rechazado por patron de credencial o token.' };
    }

    var payload;
    try {
      payload = JSON.parse(req.payload_json);
    } catch (e) {
      return { ok: false, code: 'INVALID_JSON', message: 'payload_json invalido: ' + e.message };
    }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return { ok: false, code: 'INVALID_PAYLOAD_TYPE', message: 'payload_json debe ser un objeto JSON.' };
    }

    var allowedFolders = getAllowlist('ALLOWED_FOLDER_IDS');
    var allowedTargets = getAllowlist('ALLOWED_TARGET_IDS');
    var protectedDocs = getAllowlist('PROTECTED_DOC_IDS');
    var keyErr = null;

    switch (req.operation) {
      case 'CREATE_DOC':
        keyErr = validateClosedKeys(payload, ['title', 'parentFolderId', 'content'], []);
        if (!keyErr && !allowedFolders[payload.parentFolderId]) {
          return { ok: false, code: 'FOLDER_NOT_ALLOWLISTED', message: 'parentFolderId fuera de allowlist.' };
        }
        break;
      case 'CREATE_SHEET':
        keyErr = validateClosedKeys(payload, ['title', 'parentFolderId', 'tabName', 'headers'], []);
        if (!keyErr && !allowedFolders[payload.parentFolderId]) {
          return { ok: false, code: 'FOLDER_NOT_ALLOWLISTED', message: 'parentFolderId fuera de allowlist.' };
        }
        if (!keyErr && (!Array.isArray(payload.headers) || payload.headers.length === 0)) {
          return { ok: false, code: 'INVALID_HEADERS', message: 'headers debe ser un arreglo no vacio.' };
        }
        break;
      case 'APPEND_ROWS':
        keyErr = validateClosedKeys(payload, ['sheetName', 'rows'], []);
        if (!keyErr && !allowedTargets[req.target_id]) {
          return { ok: false, code: 'TARGET_NOT_ALLOWLISTED', message: 'target_id fuera de allowlist.' };
        }
        if (!keyErr && (!Array.isArray(payload.rows) || payload.rows.length === 0 || payload.rows.length > 200)) {
          return { ok: false, code: 'INVALID_ROWS', message: 'rows debe tener entre 1 y 200 filas.' };
        }
        break;
      case 'UPDATE_RANGE':
        keyErr = validateClosedKeys(payload, ['sheetName', 'a1Range', 'values'], []);
        if (!keyErr && !allowedTargets[req.target_id]) {
          return { ok: false, code: 'TARGET_NOT_ALLOWLISTED', message: 'target_id fuera de allowlist.' };
        }
        if (!keyErr && !/^[A-Z]{1,3}[2-9][0-9]*:[A-Z]{1,3}[2-9][0-9]*$|^[A-Z]{1,3}[1-9][0-9]{1,}:[A-Z]{1,3}[1-9][0-9]{1,}$/.test(payload.a1Range)) {
          // Protege fila 1 (encabezados) salvo rangos que inician en fila >= 2
          var m = /^[A-Z]{1,3}([0-9]+):/.exec(payload.a1Range);
          if (!m || parseInt(m[1], 10) < 2) {
            return { ok: false, code: 'HEADER_ROW_PROTECTED', message: 'a1Range invalido o intenta modificar fila 1 de encabezados.' };
          }
        }
        break;
      case 'UPDATE_DOC':
        keyErr = validateClosedKeys(payload, ['mode', 'content'], ['heading']);
        if (!keyErr && !allowedTargets[req.target_id]) {
          return { ok: false, code: 'TARGET_NOT_ALLOWLISTED', message: 'target_id fuera de allowlist.' };
        }
        if (!keyErr && payload.mode !== 'APPEND_SECTION' && payload.mode !== 'REPLACE_SECTION') {
          return { ok: false, code: 'INVALID_DOC_MODE', message: 'mode debe ser APPEND_SECTION o REPLACE_SECTION.' };
        }
        break;
      case 'COPY_FILE':
        keyErr = validateClosedKeys(payload, ['newTitle', 'destFolderId'], []);
        if (!keyErr && (!allowedTargets[req.target_id] || !allowedFolders[payload.destFolderId])) {
          return { ok: false, code: 'TARGET_OR_FOLDER_NOT_ALLOWLISTED', message: 'target_id o destFolderId fuera de allowlist.' };
        }
        break;
      case 'RENAME_FILE':
        keyErr = validateClosedKeys(payload, ['newName'], []);
        if (!keyErr && !allowedTargets[req.target_id]) {
          return { ok: false, code: 'TARGET_NOT_ALLOWLISTED', message: 'target_id fuera de allowlist.' };
        }
        if (!keyErr && protectedDocs[req.target_id]) {
          return { ok: false, code: 'PROTECTED_DOC', message: 'No se permite renombrar documentos protegidos.' };
        }
        break;
      case 'MOVE_FILE':
        keyErr = validateClosedKeys(payload, ['fromFolderId', 'toFolderId'], []);
        if (!keyErr && (!allowedTargets[req.target_id] || !allowedFolders[payload.fromFolderId] || !allowedFolders[payload.toFolderId])) {
          return { ok: false, code: 'MOVE_OUT_OF_SCOPE', message: 'Archivo o carpetas fuera del espacio autorizado.' };
        }
        break;
    }

    if (keyErr) {
      return { ok: false, code: 'SCHEMA_VIOLATION', message: keyErr };
    }

    var requiresApproval = Boolean(SENSITIVE_OPERATIONS[req.operation] || protectedDocs[req.target_id]);
    return { ok: true, payload: payload, requiresApproval: requiresApproval };
  }

  /**
   * C02: Verificacion estricta de aprobacion desde ScriptProperties (nunca desde celda Sheets).
   */
  function isApprovedInScriptProperties(requestId, payloadSha256) {
    var val = getProps().getProperty('APPROVAL_' + requestId);
    if (!val) return { approved: false, status: 'PENDING_HUMAN' };
    if (val === 'DENIED') return { approved: false, status: 'DENIED' };
    if (val === 'APPROVED:' + payloadSha256) return { approved: true, status: 'APPROVED' };
    return { approved: false, status: 'TAMPER_DETECTED' };
  }

  return {
    isSystemPaused: isSystemPaused,
    computePayloadHash: computePayloadHash,
    sha256Hex: sha256Hex,
    sanitizeCellValue: sanitizeCellValue,
    sanitizeMatrix: sanitizeMatrix,
    validateRequest: validateRequest,
    isApprovedInScriptProperties: isApprovedInScriptProperties
  };
})();
