const Listing = require("../models/listing");

module.exports.index = async (req, res) => {
    const allListings = await Listing.find();
    res.render("listings/listing.ejs", { allListings });
};

module.exports.renderNewForm = (req,res) => {

    res.render("listings/create.ejs"); 
};

module.exports.createListing = async (req,res) => {
    let url = req.file.path;
    let filename = req.file.filename;

    const newListing = new Listing(req.body.listing);
    newListing.owner = req.user._id;
    newListing.image = {url, filename};
    await newListing.save();
    req.flash("success","New Listing Created Successfuly !!");
    
    res.redirect("/listings");
};

module.exports.showListing = async (req, res) => {
    let { id } = req.params;
    const data = await Listing.findById(id)
        .populate({
            path: "reviews",
        populate: {
            path: "author",
        },
    })
    .populate("owner");
    res.render("listings/show.ejs", { data });
};

module.exports.renderEditForm = async (req, res) => {
    let { id } = req.params;
    const data = await Listing.findById(id);
    
  
    // let originalImageUrl = data.image.url;
    // originalImageUrl = originalImageUrl.replace("/upload", "/upload/h_400,w_250");
    res.render("listings/edit.ejs", { data });
};

module.exports.updateListing = async (req, res) => {
   
    let { id } = req.params;
    let listing = await Listing.findByIdAndUpdate(
                    id,
                    req.body.listing,
                    {
                        runValidators: true, 
                    },

                );
    if(typeof req.file !== "undefined"){
        let url = req.file.path;
        let filename = req.file.filename;
        
        listing.image = { url, filename };
        await listing.save();
    }
    

    req.flash("success","Listing Updated Successfuly !!");
    res.redirect(`/listings/${id}`);
};

module.exports.deletelisting = async (req,res) => {
    let { id } = req.params;
    console.log(id);
    let deletedData = await Listing.findByIdAndDelete(id);
    console.log(deletedData);
    req.flash("success","Listing Deleted Successfuly !!");
    res.redirect("/listings");
};