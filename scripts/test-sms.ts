import "dotenv/config";
import { sendSMS, formatPhoneNumber } from "../src/lib/sms";

async function main() {
  const phone = process.argv[2] || "842217064";
  const message = process.argv[3] || "Este e um SMS de teste do Vitana.";

  console.log(`Phone input: ${phone}`);
  console.log(`Formatted phone: ${formatPhoneNumber(phone)}`);
  console.log(`Message: "${message}"`);
  console.log(`Sending SMS...`);

  const success = await sendSMS({ recipient: phone, message });

  if (success) {
    console.log("Success: SMS command finished successfully!");
  } else {
    console.log("Error: SMS command failed.");
  }
}

main().catch(error => {
  console.error("Script exception:", error);
  process.exit(1);
});
