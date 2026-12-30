// Stands in for Open Food Facts, so the tests don't need the internet.
import http from "node:http";

const PRODUCTS = { "0070038640349": { product_name: "Best Choice Organic Whole Milk, 64 fl oz", brands: "Best Choice" } };

http
  .createServer((request, response) => {
    const product = PRODUCTS[/\/product\/(\d+)/.exec(request.url)?.[1]];
    response.writeHead(product || request.url === "/" ? 200 : 404, { "Content-Type": "application/json" });
    response.end(JSON.stringify(product ? { product } : {}));
  })
  .listen(Number(process.argv[2]));
