const mongoose=require('mongoose');
const artwork_schema=new mongoose.Schema({
    Title: String,
    Artist_Name: String,
    Year: String,
    Category: String,
    Medium: String,
    Description: String,
    Poster: String,
    artist_id: {type: mongoose.Schema.Types.ObjectId, ref: 'user'},
    likes:[{type: mongoose.Schema.Types.ObjectId, ref: 'user'}],
    reviews:[
        {
            user:{type: mongoose.Schema.Types.ObjectId, ref: 'user'},
            user_ID: {type: mongoose.Schema.Types.ObjectId, ref: 'user'},
            text: String,
            likes:{type: Number, default: 0},
            review_text: String,
        },
    ],
    //index: {type: Number, unique: false},
});

const Artwork=mongoose.model('Artwork', artwork_schema);
module.exports=Artwork;


