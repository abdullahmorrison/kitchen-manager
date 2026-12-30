import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import net from "node:net";

// Links come from people, and this runs inside a home network, so it only ever talks to the public internet.
const PRIVATE = new net.BlockList();
for (const [address, bits] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 3]] as const) PRIVATE.addSubnet(address, bits, "ipv4");
for (const [address, bits] of [["::", 127], ["64:ff9b::", 96], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8], ["2002::", 16]] as const) PRIVATE.addSubnet(address, bits, "ipv6");

/** Whether an address is out on the internet, rather than this machine or the network it's on. */
export function isPublic(address: string) {
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address)?.[1];
  if (mapped) return isPublic(mapped);
  if (/^::ffff:/i.test(address)) return false;
  return net.isIP(address) !== 0 && !PRIVATE.check(address, net.isIPv6(address) ? "ipv6" : "ipv4");
}

/** Checks the very address that's connected to, so a name can't change its mind in between. */
const publicLookup: net.LookupFunction = (hostname, options, done) =>
  dns.lookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return done(error, "");
    const usable = addresses.filter((a) => isPublic(a.address));
    if (!usable.length) return done(new Error("Not a public address"), "");
    if (options.all) done(null, usable);
    else done(null, usable[0].address, usable[0].family);
  });

const LARGEST = 5_000_000;

function get(url: URL, signal: AbortSignal) {
  return new Promise<{ body: string } | { redirect: URL }>((resolve, reject) => {
    const host = url.hostname.replace(/^\[|\]$/g, "");
    if (!/^https?:$/.test(url.protocol) || (net.isIP(host) && !isPublic(host))) return reject(new Error("Not a web page"));
    const request = (url.protocol === "https:" ? https : http).get(url, { signal, lookup: publicLookup, headers: { "User-Agent": "Mozilla/5.0 (compatible; kitchen-manager)", Accept: "text/html" } }, (response) => {
      const { statusCode = 0, headers } = response;
      if (statusCode >= 300 && statusCode < 400 && headers.location) {
        response.resume();
        return resolve({ redirect: new URL(headers.location, url) });
      }
      if (statusCode !== 200) {
        response.resume();
        return reject(new Error(`The page answered ${statusCode}`));
      }
      const chunks: Buffer[] = [];
      let size = 0;
      response.on("data", (chunk: Buffer) => {
        size += chunk.length;
        if (size > LARGEST) response.destroy(new Error("The page is too big"));
        else chunks.push(chunk);
      });
      response.on("end", () => resolve({ body: Buffer.concat(chunks).toString("utf8") }));
      response.on("error", reject);
    });
    request.on("error", reject);
  });
}

/** The HTML of a public web page. */
export async function fetchPage(url: URL) {
  const signal = AbortSignal.timeout(15_000);
  for (let hops = 0; hops < 5; hops++) {
    const answer = await get(url, signal);
    if ("body" in answer) return answer.body;
    url = answer.redirect;
  }
  throw new Error("Too many redirects");
}
