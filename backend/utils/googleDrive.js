const fs = require('fs');
const { google } = require('googleapis');

function getDriveClient() {
  const {
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    GOOGLE_REDIRECT_URI,
    GOOGLE_REFRESH_TOKEN
  } = process.env;

  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REFRESH_TOKEN) {
    throw new Error('Google Drive OAuth credentials are not configured in environment variables. Please set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REFRESH_TOKEN.');
  }

  const oAuth2Client = new google.auth.OAuth2(
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    GOOGLE_REDIRECT_URI || 'urn:ietf:wg:oauth:2.0:oob'
  );

  oAuth2Client.setCredentials({ refresh_token: GOOGLE_REFRESH_TOKEN });
  return google.drive({ version: 'v3', auth: oAuth2Client });
}

async function uploadFileToDrive(localFilePath, driveFileName) {
  if (!fs.existsSync(localFilePath)) {
    throw new Error('Backup file not found: ' + localFilePath);
  }

  const drive = getDriveClient();
  const parentFolderId = process.env.GOOGLE_DRIVE_BACKUP_FOLDER_ID;
  const metadata = { name: driveFileName };
  if (parentFolderId) metadata.parents = [parentFolderId];

  const media = {
    mimeType: 'application/json',
    body: fs.createReadStream(localFilePath)
  };

  const response = await drive.files.create({
    requestBody: metadata,
    media,
    fields: 'id,name'
  });

  return response.data;
}

module.exports = {
  uploadFileToDrive
};
