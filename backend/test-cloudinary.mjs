

import "dotenv/config";
import { readFile } from "node:fs/promises";

async function main() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary environment variables are missing.");
  }

  const image = await readFile("./test-image.jpg");
  const form = new FormData();

  form.append(
    "file",
    new Blob([image], { type: "image/jpeg" }),
    "test-image.jpg",
  );
  form.append("public_id", `diagnostic-${Date.now()}`);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    {
      method: "POST",
      headers: {
        Authorization:
          "Basic " +
          Buffer.from(`${apiKey}:${apiSecret}`).toString("base64"),
      },
      body: form,
    },
  );

  console.log("HTTP status:", response.status);
  console.log("X-Cld-Error:", response.headers.get("x-cld-error"));
  console.log("Response body:", await response.text());
}

main().catch((error) => {
  console.error("Diagnostic failed:", error.message);
});
