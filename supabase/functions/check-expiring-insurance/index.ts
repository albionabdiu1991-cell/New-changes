import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface Car {
  id: string;
  make: string;
  model: string;
  license_plate: string;
  insurance_expiry: string;
  created_by: string;
  insurance_notification_email: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const resendApiKey = Deno.env.get("RESEND_API_KEY");

    if (!supabaseUrl || !supabaseServiceKey || !resendApiKey) {
      throw new Error("Missing required environment variables");
    }

    const today = new Date();
    const thirtyDaysFromNow = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);
    const todayStr = today.toISOString().split("T")[0];
    const thirtyDaysStr = thirtyDaysFromNow.toISOString().split("T")[0];

    const carsResponse = await fetch(
      `${supabaseUrl}/rest/v1/cars?insurance_expiry=gte.${todayStr}&insurance_expiry=lte.${thirtyDaysStr}&select=*`,
      {
        headers: {
          "Authorization": `Bearer ${supabaseServiceKey}`,
          "Content-Type": "application/json",
        },
      }
    );

    if (!carsResponse.ok) {
      throw new Error(`Failed to fetch cars: ${carsResponse.statusText}`);
    }

    const cars: Car[] = await carsResponse.json();

    if (cars.length === 0) {
      return new Response(
        JSON.stringify({ message: "No cars with expiring insurance found" }),
        {
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    for (const car of cars) {
      const notificationEmail = car.insurance_notification_email;
      if (!notificationEmail) continue;

      const expiryDate = new Date(car.insurance_expiry);
      const daysUntil = Math.ceil(
        (expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
      );

      const emailBody = `
Hello,

This is a reminder that the insurance for your vehicle is expiring soon.

Vehicle Details:
- Make: ${car.make}
- Model: ${car.model}
- License Plate: ${car.license_plate}
- Insurance Expires: ${car.insurance_expiry}
- Days Until Expiry: ${daysUntil}

Please renew your insurance before the expiry date.

Best regards,
Car Registration System
      `;

      const emailResponse = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "noreply@resend.dev",
          to: notificationEmail,
          subject: `Insurance Expiry Reminder - ${car.make} ${car.model} (${car.license_plate})`,
          text: emailBody,
        }),
      });

      if (!emailResponse.ok) {
        console.error(
          `Failed to send email to ${notificationEmail}:`,
          await emailResponse.text()
        );
      }
    }

    return new Response(
      JSON.stringify({
        message: `Processed ${cars.length} cars with expiring insurance`,
        carsProcessed: cars.length,
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});
