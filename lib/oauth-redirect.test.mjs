import assert from "node:assert/strict";
import test from "node:test";
import { createJiti } from "jiti";

const jiti = createJiti(import.meta.url, { tsconfigPaths: true });
const { unreachableRedirectOrigin } = await jiti.import("./oauth-redirect.ts");

test("a page opened by a LAN address or host name is told where the sign-in will send the browser", () => {
  assert.equal(unreachableRedirectOrigin("http://127.0.0.1:1455/auth/callback", "192.168.1.20"), "http://127.0.0.1:1455");
  assert.equal(unreachableRedirectOrigin("http://localhost:53692/callback", "pi.example.com"), "http://localhost:53692");
  assert.equal(unreachableRedirectOrigin("http://localhost:1455/auth/callback", "[fd00::20]"), "http://localhost:1455");
});

test("a page opened on the same computer as pi is told nothing", () => {
  for (const host of ["localhost", "127.0.0.1", "127.1.2.3", "[::1]", "pi.localhost"]) {
    assert.equal(unreachableRedirectOrigin("http://127.0.0.1:1455/auth/callback", host), null, host);
  }
});

test("a prompt for a code the provider shows is not a redirect", () => {
  assert.equal(unreachableRedirectOrigin("code#state", "192.168.1.20"), null);
  assert.equal(unreachableRedirectOrigin("company.ghe.com", "192.168.1.20"), null);
  assert.equal(unreachableRedirectOrigin("https://platform.claude.com/oauth/code/callback", "192.168.1.20"), null);
  assert.equal(unreachableRedirectOrigin(null, "192.168.1.20"), null);
});
