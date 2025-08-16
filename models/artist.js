const mongoose=require('mongoose');
const artist_schema = new mongoose.Schema({
    created_artworks: [{ type: mongoose.Schema.Types.ObjectId, ref: 'artwork' }],
    hosted_workshops: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Workshop' }],
    followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'user' }],
});

const Artist = mongoose.model('artist', artist_schema);
module.exports = Artist;



