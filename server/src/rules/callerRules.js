// Who is calling, as the authentication middleware sets it on `request.caller.kind`.

export const CALLER_KIND = {
  signedInLearner: 'user', // Google sign-in in the web app (/app/v1)
  extensionKeyHolder: 'key', // personal key in `X-Extension-Key` (/public/v1)
  anonymous: 'anonymous', // /public/v1 without a key: may only look words up
};
