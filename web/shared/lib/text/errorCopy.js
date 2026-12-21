// The words for each kind of failure (kinds come from `errorKind` in web/adapters/errors.js).
// Every string is a key in features/language/locale/*.json.

export const ERROR_COPY = {
  '404': {
    code: 'Error 404',
    title: 'This road does not lead anywhere',
    lead: 'The page you opened does not exist, or the lesson was moved. Check the address, or go back to your lessons.',
    short: 'This item was not found.',
  },
  offline: {
    code: 'No connection',
    title: 'We cannot reach the server',
    lead: 'Your progress is safe on this device. Check your internet connection, then try again.',
    short: 'Cannot reach the server. Check your connection.',
  },
  server: {
    code: 'Server problem',
    title: 'Something went wrong on our side',
    lead: 'It is not you. Wait a moment and try again. Your progress is saved on this device.',
    short: 'Something went wrong on our side. Try again.',
  },
  signedout: {
    code: 'Signed out',
    title: 'Please sign in again',
    lead: 'Your sign-in expired. Sign in with Google to keep your progress in sync. You can also continue as a guest on this device.',
    short: 'Please sign in again.',
  },
  slow: {
    code: 'Slow down',
    title: 'Too many requests',
    lead: 'You made many requests in a short time. Wait a minute, then try again.',
    short: 'Too many requests. Try again in a minute.',
  },
  crash: {
    code: 'Unexpected error',
    title: 'This screen stopped working',
    lead: 'Try again. If it happens again, send us the details below.',
    short: 'Something went wrong.',
  },
};

export const errorCopyOf = (kind) => ERROR_COPY[kind] || ERROR_COPY.crash;
