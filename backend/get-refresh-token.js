const { google } = require('googleapis');
require('dotenv').config();

const client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  'urn:ietf:wg:oauth:2.0:oob'
);

async function exchangeCode(authCode) {
  try {
    const { tokens } = await client.getToken(authCode);
    console.log('\n✅ SUCCESS! Copy this refresh token to your .env:\n');
    console.log('GOOGLE_REFRESH_TOKEN=' + tokens.refresh_token);
    console.log('\nFull tokens object:');
    console.log(tokens);
  } catch (error) {
    console.error('❌ Error exchanging code:', error.message);
  }
}

const code = process.argv[2];
if (!code) {
  console.log('Usage: node get-refresh-token.js <AUTH_CODE>');
  process.exit(1);
}

exchangeCode(code);
