import crypto from "crypto";
import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/adminSession";

export async function POST(req: Request) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET?.trim();

  if (!cloudName || (!uploadPreset && (!apiKey || !apiSecret))) {
    return NextResponse.json(
      {
        error:
          "Cloudinary is not configured. Add CLOUDINARY_CLOUD_NAME and either CLOUDINARY_UPLOAD_PRESET or CLOUDINARY_API_KEY + CLOUDINARY_API_SECRET to .env.local.",
      },
      { status: 500 }
    );
  }

  try {
    const incoming = await req.formData();
    const file = incoming.get("file");
    const productId = String(incoming.get("productId") || "product")
      .replace(/[^a-z0-9-_]/gi, "-")
      .toLowerCase();

    if (!(file instanceof Blob)) {
      return NextResponse.json({ error: "No image file provided." }, { status: 400 });
    }

    const folder = "roost/products";
    const publicId = `${productId}-${Date.now()}`;
    const outgoing = new FormData();
    outgoing.append("file", file, `${publicId}.jpg`);
    outgoing.append("folder", folder);
    outgoing.append("public_id", publicId);

    if (apiKey && apiSecret) {
      const timestamp = String(Math.floor(Date.now() / 1000));
      const toSign = `folder=${folder}&public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
      const signature = crypto.createHash("sha1").update(toSign).digest("hex");
      outgoing.append("api_key", apiKey);
      outgoing.append("timestamp", timestamp);
      outgoing.append("signature", signature);
    } else if (uploadPreset) {
      outgoing.append("upload_preset", uploadPreset);
    }

    const resp = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: "POST",
      body: outgoing,
    });

    const data = (await resp.json()) as { secure_url?: string; error?: { message?: string } };
    if (!resp.ok || !data.secure_url) {
      return NextResponse.json(
        { error: data.error?.message || "Cloudinary upload failed." },
        { status: resp.status || 500 }
      );
    }

    // Serve via Cloudinary auto-format & auto-quality (WebP/AVIF)
    const optimizedUrl = data.secure_url.includes("/upload/")
      ? data.secure_url.replace("/upload/", "/upload/f_auto,q_auto/")
      : data.secure_url;

    return NextResponse.json({ ok: true, url: optimizedUrl });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to upload image." },
      { status: 500 }
    );
  }
}
