require("dotenv").config();

const mongoose = require("mongoose");
const initData = require("./data.js");
const Listing = require("../models/listing.js");

async function main() {
    try {
        await mongoose.connect(process.env.ATLASDB_URL);
        console.log("Atlas connected");

        await Listing.deleteMany({ seedId: { $exists: true } });

        const listings = initData.data.map((obj, index) => ({
            ...obj,
            owner: null,
            seedId: `seed-${index + 1}`,
        }));

        await Listing.insertMany(listings);

        console.log("Data initialized successfully");
    } catch (err) {
        console.error(err);
    } finally {
        await mongoose.connection.close();
    }
}

main();
// const mongoose = require("mongoose");
// const initData = require("./data.js");
// const Listing = require("../models/listing.js");

// main()
//     .then(() => {
//         console.log("connection successful");
//     })
//     .catch((err) => {
//         console.log(err);
//     });

// async function main() {
//     await mongoose.connect('mongodb://127.0.0.1:27017/wanderlust');
// }

// const initDB = async () => {
//     await Listing.deleteMany({});
//     initData.data = initData.data.map((obj) => ({
//         ...obj,
//         owner : "69f31195bb2089ea335985b8",
//     }));
//     await Listing.insertMany(initData.data);
//     console.log("Data was initialized");
// };

// initDB();
