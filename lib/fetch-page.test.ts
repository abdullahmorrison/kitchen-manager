import http from "node:http";
import type { AddressInfo } from "node:net";
import { expect, it } from "vitest";
import { fetchPage, isPublic } from "./fetch-page";

it("tells the internet from the home network", () => {
  expect(["93.184.216.34", "2606:4700::1111"].every(isPublic)).toBe(true);
  const home = ["127.0.0.1", "10.0.0.5", "192.168.1.10", "172.20.0.2", "100.72.1.1", "169.254.169.254", "0.0.0.0", "::1", "::", "fe80::1", "fd7a:115c::1", "::ffff:192.168.1.1", "::ffff:c0a8:101", "not an address"];
  expect(home.filter(isPublic)).toEqual([]);
});

it("won't open anything at home, by address or by name", async () => {
  const server = http.createServer((_, res) => res.end("secret")).listen(0, "127.0.0.1");
  await new Promise((ready) => server.once("listening", ready));
  const { port } = server.address() as AddressInfo;
  for (const host of ["127.0.0.1", "localhost", "[::ffff:127.0.0.1]", "2130706433"]) {
    await expect(fetchPage(new URL(`http://${host}:${port}/`))).rejects.toThrow();
  }
  await expect(fetchPage(new URL("file:///etc/hostname"))).rejects.toThrow("Not a web page");
  server.close();
});
