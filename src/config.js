/* Runtime configuration.

   This file is deliberately excluded from the bundle (rollup.config.js marks
   './config.js' external) and copied to dist/ untouched, so a deployment can
   mount its own version over it and change behaviour with a container restart
   instead of a rebuild. The service worker also serves it fresh (sw.js) rather
   than from the precache, for the same reason.

   Recognised options — all optional, each falling back to a built-in default:

     appName               Name shown on the sign-in and register screens, and
                           the last fallback for the document title. Once
                           signed in, the tree's own "App title" setting
                           (Admin settings) wins over this.
     hideRegisterLink      Hide "Register new account" on the sign-in screen.
     hideDNALink           Hide the DNA section from the sidebar.
     hideResearcherDetails Hide researcher details in system information.
     loginRedirect         Where to send a user after signing in.
     mapBaseStyleLight     MapLibre style URL for the light theme.
     mapBaseStyleDark      MapLibre style URL for the dark theme.
     mapOhmStyle           MapLibre style URL for the historical map layer.
*/
window.grampsjsConfig = {}
