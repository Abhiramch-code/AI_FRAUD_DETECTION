// ============================================================================
// Gmail Integration Service
// OAuth2 via Google Identity Services + Gmail REST API
// ============================================================================

const GMAIL_API_BASE = 'https://gmail.googleapis.com/gmail/v1/users/me';
const SCOPES = 'https://www.googleapis.com/auth/gmail.readonly';

// Google OAuth Client ID — replace with your own from Google Cloud Console
const CLIENT_ID = '1024194517748-k53f9oqdeudmpbfkgaatu76ug4m97uap.apps.googleusercontent.com';

let tokenClient = null;
let accessToken = sessionStorage.getItem('gmail_access_token') || null;

// ---- Initialize the Google OAuth Token Client ----
export function initGmailAuth() {
  return new Promise((resolve) => {
    const check = () => {
      if (window.google?.accounts?.oauth2) {
        tokenClient = window.google.accounts.oauth2.initTokenClient({
          client_id: CLIENT_ID,
          scope: SCOPES,
          callback: () => {}, // overridden at sign-in time
        });
        resolve(true);
      } else {
        setTimeout(check, 200);
      }
    };
    check();
  });
}

// ---- Prompt user to sign in and grant Gmail read access ----
export function signInWithGmail() {
  return new Promise((resolve, reject) => {
    if (!tokenClient) {
      reject(new Error('Gmail auth not initialized. Call initGmailAuth() first.'));
      return;
    }
    tokenClient.callback = (response) => {
      if (response.error) {
        reject(new Error(response.error));
        return;
      }
      accessToken = response.access_token;
      sessionStorage.setItem('gmail_access_token', accessToken);
      resolve(accessToken);
    };
    tokenClient.requestAccessToken({ prompt: 'consent' });
  });
}

// ---- Check if we already have a valid token ----
export function isGmailConnected() {
  return !!accessToken;
}

// ---- Revoke access ----
export function disconnectGmail() {
  if (accessToken) {
    window.google.accounts.oauth2.revoke(accessToken);
    accessToken = null;
    sessionStorage.removeItem('gmail_access_token');
  }
}

// ---- Fetch email list from inbox ----
export async function fetchEmails(maxResults = 30, query = '') {
  if (!accessToken) throw new Error('Not authenticated. Connect Gmail first.');

  const params = new URLSearchParams({
    maxResults: String(maxResults),
    labelIds: 'INBOX',
  });
  if (query) params.set('q', query);

  const listResp = await fetch(`${GMAIL_API_BASE}/messages?${params}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (listResp.status === 401) {
    accessToken = null;
    throw new Error('Gmail session expired. Please reconnect.');
  }
  if (!listResp.ok) throw new Error(`Gmail API error: ${listResp.status}`);

  const listData = await listResp.json();
  if (!listData.messages || listData.messages.length === 0) return [];

  // Fetch full details for each message (batched with Promise.all in chunks)
  const messageIds = listData.messages.map((m) => m.id);
  const emails = [];

  // Fetch in chunks of 10 to avoid rate limits
  for (let i = 0; i < messageIds.length; i += 10) {
    const chunk = messageIds.slice(i, i + 10);
    const results = await Promise.all(
      chunk.map((id) =>
        fetch(`${GMAIL_API_BASE}/messages/${encodeURIComponent(id)}?format=full`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        }).then((r) => (r.ok ? r.json() : null))
      )
    );
    emails.push(...results.filter(Boolean));
  }

  return emails.map(parseEmail);
}

// ---- Parse a Gmail message into a clean object ----
function parseEmail(msg) {
  const headers = msg.payload?.headers || [];
  const getHeader = (name) =>
    headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value || '';

  const subject = getHeader('Subject');
  const from = getHeader('From');
  const to = getHeader('To');
  const date = getHeader('Date');

  // Extract body text
  let body = '';
  if (msg.payload) {
    body = extractTextFromParts(msg.payload);
  }
  if (!body && msg.snippet) {
    body = msg.snippet;
  }

  return {
    id: msg.id,
    threadId: msg.threadId,
    subject,
    from,
    to,
    date,
    snippet: msg.snippet || '',
    body: body.slice(0, 5000), // Cap for analysis
    labels: msg.labelIds || [],
  };
}

// ---- Recursively extract text from MIME parts ----
function extractTextFromParts(part) {
  if (part.mimeType === 'text/plain' && part.body?.data) {
    return decodeBase64Url(part.body.data);
  }
  if (part.parts) {
    for (const child of part.parts) {
      const text = extractTextFromParts(child);
      if (text) return text;
    }
  }
  // Fallback to HTML stripped
  if (part.mimeType === 'text/html' && part.body?.data) {
    const html = decodeBase64Url(part.body.data);
    return stripHtml(html);
  }
  return '';
}

// ---- Decode base64url encoded content ----
function decodeBase64Url(str) {
  try {
    const base64 = str.replace(/-/g, '+').replace(/_/g, '/');
    return decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
  } catch {
    return '';
  }
}

// ---- Strip HTML tags ----
function stripHtml(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return doc.body?.textContent || '';
}
