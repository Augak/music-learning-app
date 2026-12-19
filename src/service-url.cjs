'use strict';

function normalizeServiceUrl(input) {
  const value = String(input ?? '').trim();
  if (!value) return '';
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error('Enter a valid full service URL.');
  }
  if (!['http:', 'https:'].includes(url.protocol) || !url.hostname) {
    throw new Error('Service URL must use http:// or https://.');
  }
  if (url.username || url.password) {
    throw new Error('Remove usernames and passwords from the service URL.');
  }
  if (url.search || url.hash) {
    throw new Error('Service URL must not contain a query string or fragment.');
  }
  return `${url.origin}${url.pathname.replace(/\\/+$/, '')}`;
}

module.exports = { normalizeServiceUrl };
