console.log("Daraja test script started");
const axios = require("axios");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config({ path: path.resolve(__dirname, "../.env") });

async function testDarajaToken() {
  const consumerKey = process.env.DARAJA_CONSUMER_KEY;
  const consumerSecret = process.env.DARAJA_CONSUMER_SECRET;

  if (!consumerKey || !consumerSecret) {
    console.error(
      "Missing DARAJA_CONSUMER_KEY or DARAJA_CONSUMER_SECRET in backend/.env"
    );
    process.exitCode = 1;
    return;
  }

  try {
    const credentials = Buffer.from(
      `${consumerKey}:${consumerSecret}`
    ).toString("base64");

    const response = await axios.get(
      "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials",
      {
        headers: {
          Authorization: `Basic ${credentials}`,
          Accept: "application/json",
        },
        timeout: 15000,
      }
    );

    if (!response.data.access_token) {
      throw new Error("Daraja did not return an access token.");
    }

    console.log("Daraja sandbox authentication successful.");
    console.log("Token type:", response.data.token_type);
    console.log(
      "Token expires in:",
      response.data.expires_in,
      "seconds"
    );
    console.log("Access token received. Token value hidden for security.");
  } catch (error) {
    if (axios.isAxiosError(error)) {
      console.error(
        "Daraja authentication failed:",
        error.response?.status ?? error.code ?? "Network error"
      );
      console.error(
        "Response:",
        error.response?.data?.errorMessage ??
          error.response?.data?.error ??
          error.message
      );
    } else {
      console.error("Test failed:", error.message);
    }

    process.exitCode = 1;
  }
}

testDarajaToken();