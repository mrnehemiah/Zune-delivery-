import { db } from "./auth-shared.js";
import { mountOptionalMfa } from "./mfa-optional.js";
const { data, error } = await db.auth.getSession();
if (error || !data.session) location.replace("./login.html");
else await mountOptionalMfa(document.querySelector("#driverMfaSettings"), db);
