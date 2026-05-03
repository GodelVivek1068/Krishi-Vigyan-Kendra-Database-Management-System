const { google } = require('googleapis');
require('dotenv').config();

const client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  'urn:ietf:wg:oauth:2.0:oob'
);

const scopes = ['https://www.googleapis.com/auth/drive.file'];
const url = client.generateAuthUrl({ 
  access_type: 'offline', 
  scope: scopes, 
  prompt: 'consent' 
});

console.log('\n📱 STEP 1: Go to this URL and authorize:\n');
console.log(url);
console.log('\n📝 STEP 2: After authorizing, you will get a code.');
console.log('Run: node get-refresh-token.js <PASTE_CODE_HERE>\n');
