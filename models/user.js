const mongoose=require('mongoose');
const user_schema=new mongoose.Schema({
    username:{type: String, unique: true},
    password: String,
    role:{type: String, enum:['patron', 'artist'], default: 'patron'},
    artist_details:{
        bio:String,
        artworks:[{type: mongoose.Schema.Types.ObjectId, ref: 'artwork' ,}],
        followed_artists:[{type: mongoose.Schema.Types.ObjectId, ref: 'user',}],
        reviews: [
            {
                artwork_ID: {type: mongoose.Schema.Types.ObjectId, ref: 'artwork'},
                review_text: String,
            },
        ],
        liked_artworks:[{type: mongoose.Schema.Types.ObjectId, ref: 'artwork',}],
        notifications:[
            {
                type: String,
                message: String,
                timestamp: {type: Date, default: Date.now},
                read:{type: Boolean, default: false},
            },
        ],
    },
    enrolled_workshops:[{type: mongoose.Schema.Types.ObjectId, ref: 'Workshop'}],
    created_artworks: [{ type: mongoose.Schema.Types.ObjectId, ref: 'user' }],
    hosted_workshops: [{ type: mongoose.Schema.Types.ObjectId, ref: 'user' }],
    followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'user' }],
},
{
    strictPopulate: false,

});
const User=mongoose.model('user', user_schema);
module.exports=User;

