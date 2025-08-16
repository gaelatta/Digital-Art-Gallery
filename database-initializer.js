const mongoose=require('mongoose');
const artwork=require('./models/artwork');
const user=require('./models/user');
const fs=require('fs');
const path=require('path');

const url='mongodb://127.0.0.1/OpenGallery';

mongoose.connect(url)
.then(async()=>{
    console.log('Connected to database');
    const data=JSON.parse(fs.readFileSync('gallery.json', 'utf8'));

    for(const item of data){
        const artist=await user.findOne({username: item.Artist});
        if(!artist){
                const artist_data={
                    username: item.Artist,
                    password: 'password',
                    role: 'artist',
                    artist_details:{
                        bio: 'bio',
                        artworks:[],
                        followed_artists:[],
                        reviews:[],
                        liked_artworks:[],
                        notifications:[],
                    },
                    enrolled_workshops:[],
                    created_artworks: [],
                    hosted_workshops: [],
                    followers: [],
                };
                const new_artist=new user(artist_data);
                await new_artist.save();
        }
    }

    for(const item of data){
        const artist=await user.findOne({username: item.Artist});
        if(artist){
            const new_artworkData={
                Title:item.Title,
                Artist_Name: item.Artist,
                Year:Number(item.Year),
                Category: item.Category,
                Medium:item.Medium,
                Description: item.Description,
                Poster:item.Poster,
                artist_id: artist._id,
                reviews: [],
                likes:[],
            };

            const new_artwork=new artwork(new_artworkData);
            const save_art=await new_artwork.save();

            artist.created_artworks.push(save_art);
            await artist.save();
            console.log('Artwork saved successfully', save_art.Title);
        }else{
            console.log('Not found');
        }
    }
    console.log('Data successfully sent');
})
    .catch((err)=>{
        console.error(err);
    })
    .finally(async ()=>{
        await mongoose.connection.close();
        console.log('Database connection closed');
    });

    