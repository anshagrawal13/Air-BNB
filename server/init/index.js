// Fills the database with sample Indian listings.
//
//   cd server
//   node init/index.js                 add / refresh the sample listings (safe to run again)
//   node init/index.js --refresh-images  also look the photos up again
//   node init/index.js --offline       don't call the internet; store placeholder images
//   node init/index.js --remove-samples  delete only the sample listings created by this script
//   node init/index.js --wipe-all      DELETE EVERY LISTING (see the safeguards below)
//
// It uses ATLASDB_URL from your .env file.
//
// Safety:
//  * Normal runs never delete anything. Sample listings carry a `seedId`, so running the script
//    again updates them in place (no duplicates) and leaves every listing people created untouched.
//  * --wipe-all is for a throw-away development database only. It refuses to run when
//    NODE_ENV=production and also needs ALLOW_DB_WIPE=true in the environment.
require("dotenv").config();

const mongoose = require("mongoose");
const { data } = require("./data.js");
const Listing = require("../models/listing.js");
const User = require("../models/user.js");

const args = new Set(process.argv.slice(2));
const OFFLINE = args.has("--offline");
const REFRESH_IMAGES = args.has("--refresh-images");

const USER_AGENT = "WanderLustSampleData/1.0 (demo project; contact: project owner)";

// Looks for a landscape photo on Wikimedia Commons. Returns { url, filename } or null.
async function findPhoto(query, used) {
    const api = new URL("https://commons.wikimedia.org/w/api.php");
    api.search = new URLSearchParams({
        action: "query", format: "json", generator: "search", gsrnamespace: "6", gsrlimit: "12",
        gsrsearch: `${query} filetype:bitmap`, prop: "imageinfo", iiprop: "url|size|mime", iiurlwidth: "1200",
    });
    const res = await fetch(api, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error(`Commons answered ${res.status}`);
    const json = await res.json();
    const pages = Object.values((json.query && json.query.pages) || {}).sort((a, b) => a.index - b.index);

    const skip = /map|logo|flag|diagram|coat|locator|plan|chart|icon|stamp|poster|painting|drawing|\.svg|\.png|\.gif/i;
    for (const page of pages) {
        const info = page.imageinfo && page.imageinfo[0];
        if (!info || info.mime !== "image/jpeg" || skip.test(page.title)) continue;
        if (info.width < 1000 || info.width < info.height * 1.2) continue; // want a wide, decent-sized photo
        if (used.has(info.thumburl)) continue;
        return { url: info.thumburl, filename: page.title.replace(/^File:/, "") };
    }
    return null;
}

// A neutral picture that needs no network, so a listing is never left without an image.
function placeholder(listing) {
    const label = `${listing.location}`.replace(/[<>&"']/g, "");
    const svg =
        `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800">` +
        `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ccfbf1"/><stop offset="1" stop-color="#5eead4"/></linearGradient></defs>` +
        `<rect width="1200" height="800" fill="url(#g)"/>` +
        `<text x="600" y="410" font-family="sans-serif" font-size="56" font-weight="700" fill="#134e4a" text-anchor="middle">${label}</text>` +
        `<text x="600" y="470" font-family="sans-serif" font-size="30" fill="#115e59" text-anchor="middle">${listing.state}</text></svg>`;
    return { url: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`, filename: "placeholder" };
}

async function photosFor(listing, report) {
    if (OFFLINE) return [placeholder(listing)];
    const found = [];
    const used = new Set();
    for (const query of listing.imageQueries || []) {
        try {
            const photo = await findPhoto(query, used);
            if (photo) {
                found.push(photo);
                used.add(photo.url);
            }
        } catch (err) {
            report.errors.add(err.message);
        }
        if (found.length >= 3) break;
    }
    if (found.length === 0) report.placeholders.push(listing.title);
    return found.length ? found : [placeholder(listing)];
}

async function ensureHost() {
    let host = await User.findOne({ username: "demo_host" });
    if (!host) {
        host = await User.register(new User({ username: "demo_host", email: "demo_host@example.com" }), "demo-password-123");
        console.log("Created demo host account: demo_host / demo-password-123");
    }
    return host;
}

async function main() {
    if (!process.env.ATLASDB_URL) {
        throw new Error("ATLASDB_URL is not set. Copy .env.example to .env first.");
    }
    await mongoose.connect(process.env.ATLASDB_URL);

    if (args.has("--wipe-all")) {
        if (process.env.NODE_ENV === "production" || process.env.ALLOW_DB_WIPE !== "true") {
            throw new Error("--wipe-all deletes EVERY listing. It only runs on a development database with ALLOW_DB_WIPE=true (and never with NODE_ENV=production).");
        }
        const { deletedCount } = await Listing.deleteMany({});
        console.log(`Deleted ${deletedCount} listings.`);
        if (args.size === 1) return;
    }

    if (args.has("--remove-samples")) {
        const { deletedCount } = await Listing.deleteMany({ seedId: { $exists: true } });
        console.log(`Removed ${deletedCount} sample listings. Listings created by users were not touched.`);
        return;
    }

    const host = await ensureHost();
    const report = { placeholders: [], errors: new Set() };
    let created = 0;
    let updated = 0;

    for (const item of data) {
        const { imageQueries, ...fields } = item;
        const existing = await Listing.findOne({ seedId: item.seedId });
        const keepPhotos = existing && existing.image && existing.image.filename !== "placeholder" && !REFRESH_IMAGES;

        const doc = { ...fields, country: "India", owner: host._id };
        if (!keepPhotos) {
            const [cover, ...gallery] = await photosFor(item, report);
            doc.image = cover;
            doc.gallery = gallery;
        }

        if (existing) {
            existing.set(doc);
            await existing.save();
            updated += 1;
        } else {
            await Listing.create(doc);
            created += 1;
        }
    }

    console.log(`Sample data ready: ${created} created, ${updated} updated. User-created listings were left alone.`);
    if (report.placeholders.length) {
        console.log(`No photo could be found for ${report.placeholders.length} listing(s); a placeholder image was used:`);
        report.placeholders.forEach((t) => console.log(`  - ${t}`));
        if (report.errors.size) console.log(`Reason(s): ${[...report.errors].join("; ")}. Re-run with internet access, or add --refresh-images later.`);
    }
}

main()
    .catch((err) => {
        console.error(err.message);
        process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
