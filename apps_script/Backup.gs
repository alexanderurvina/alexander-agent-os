/**
 * Alexander Agent OS v3.0 — Respaldos Automáticos y Salud del Sistema
 * Archivo: Backup.gs
 */

function runScheduledBackup() {
  var props = PropertiesService.getScriptProperties();
  if (OS_SECURITY.isSystemPaused()) return;

  var backupFolderId = props.getProperty('BACKUP_FOLDER_ID');
  var targetsRaw = props.getProperty('BACKUP_SOURCE_IDS');
  if (!backupFolderId || !targetsRaw) return;

  var backupFolder = DriveApp.getFolderById(backupFolderId);
  var sourceIds = JSON.parse(targetsRaw);
  var stamp = Utilities.formatDate(new Date(), 'America/Mexico_City', 'yyyy-MM-dd_HHmm');

  for (var i = 0; i < sourceIds.length; i++) {
    var src = DriveApp.getFileById(sourceIds[i]);
    var copyName = 'BKP_' + stamp + '_' + src.getName();
    src.makeCopy(copyName, backupFolder);
  }
  pruneOldBackups(backupFolder, 16);
}

function pruneOldBackups(folder, maxKeep) {
  var files = [];
  var iter = folder.getFiles();
  while (iter.hasNext()) {
    var f = iter.next();
    files.push({ file: f, date: f.getDateCreated().getTime() });
  }
  if (files.length <= maxKeep) return;
  files.sort(function (a, b) { return b.date - a.date; });
  for (var i = maxKeep; i < files.length; i++) {
    files[i].file.setTrashed(true);
  }
}
