const express=require('express');
const mongoose=require('mongoose');
const bodyParser=require('body-parser');
const path=require('path');
const ejs=require('ejs');
const port=3000;

const Artwork = require('./models/artwork');
const User=require('./models/user');
const Artist=require('./models/artist');
const Workshop=require('./models/workshop');

const app=express();

app.use(express.static('public'));//css and js saved here
app.set('view engine', 'ejs');

app.use(express.urlencoded({extended: true}));
app.use(express.json());

mongoose.connect('mongodb://127.0.0.1/OpenGallery');

const session=require('express-session');
app.use(session({
    secret: 'secret-key',
    resave: false,
    saveUninitialized: true,
}));

app.get('/get-user_ID', (req,res)=>{
    const userID=req.session.user_ID;
    if(userID){
        res.json({user_ID: userID});
    }else{
        res.status(401).json({error: 'user not authenticated'});
    }
}); 


function getSessionUserID(req){
    return req.session && req.session.user_ID ? req.session.user_ID : null;
}

//Homepage
app.get('/', (req,res)=>{
    res.render('index');
});

//login page
app.get('/login', (req,res)=>{
    res.render('login');
})

//logout
app.get('/logout', (req,res)=>{
    req.session.destroy((err)=>{
        if(err){
            console.error('Error destroying session: ', err);
        }
        res.redirect('/');
        
    });
});

//create an account
app.get('/register', (req,res)=>{
    res.render('register');
});

//registering an account
app.post('/register', async(req,res)=>{
    const{username, password, role}=req.body;

    try{
        const result=await User.findOneAndUpdate(
            {username: username},
            {$setOnInsert: {username, password, role, followed_artists:[], }},
            {upsert: true, new:true}
        );

        if(!result){
            return res.status(400).json({error: 'Username is already taken' });
        }

        if(result.role==='artist'){
            res.redirect('/add-artwork')
        }else{
            res.redirect('/login');
        }
    }catch(error){
        console.error('Error registering user:', error);
        res.status(500).json({error: 'Internal Server Error'});
    }
});

//user logging in
app.post('/login', async(req,res)=>{
    const{username, password}=req.body;

    try{
        const user=await User.findOne({username, password});
        if(!user){
            return res.status(401).json({error: 'Invalid credentials'});
        }
        req.session.user_ID=user._id; 
        res.redirect('/artwork');
    }catch(error){
        console.error('Error during login:', error);
        res.status(500).json({error: 'Internal Server Error'});
    }
});


//switching between patron and artist
app.post('/switch', async(req,res)=>{
    const{user_ID}=req.body;
    console.log(user_ID);
    try{
        const user=await User.findById(user_ID);
        if(!user){
            return res.status(404).json({error: 'User not found'});
        }
        user.role=user.role=='patron' ? 'artist' : 'patron';
        await user.save();

        if(user.role==='patron'){
            if(user.created_artworks.length===0){
                return res.json({promptToAddArtwork: true});
            }
        }
        res.json({success: true, role: user.role})
    }catch(error){
        console.error('Error switching account type:', error);
        res.status(500).json({error: 'Internal Server Error'});
    }
});

//get user information when switch between artist and patron
app.get('/info/:user_ID', async(req,res)=>{
    const {user_ID}=req.params;
    try{
        const user=await User.findById(user_ID);
        if(!user){
            return res.status(404).json({error: 'User not found'});
        }

        res.json({username: user.username, role: user.role, artist_details: user.artist_details});
    }catch(error){
        console.error('Error switching account type:', error);
        res.status(500).json({error: 'Internal Server Error'});
    }
});

//get user page
app.get('/user/:user_ID', async(req,res)=>{
    const{user_ID}=req.params;
    if (!mongoose.Types.ObjectId.isValid(user_ID)) {
        return res.status(400).json({ error: 'Invalid user ID' });
    }
    try{
        const user=await User
            .findById(user_ID)
            .populate('followed_artists liked_artworks reviews.artwork created_artworks workshops');
        if(!user){
            return res.status(404).json({error: 'User not found'});
        }
        console.log('User ID:', req.session.user_ID);
        console.log('User', user);
        res.render('userpage', {user});
    }catch(error){
        console.error('Error getting user information', error);
        res.status(500).json({error: 'Internal Server Error'});
    }
});

//to get artisits the user is following
app.get('/followed-artisits/:user_ID', async (req,res)=>{
    const{user_ID}=req.params;
    try{
        const user=await User.findById(user_ID).populate('followed_artists');
        if(!user){
            return res.status(404).json({error: 'User not found'});
        }
        res.json({followed_artists: user.followed_artists});
    }catch(error){
        console.error('Error getting followed artists:', error);
        res.status(500).json({error: 'Internal Server Error'});
    }
});

//follow an artist
app.post('/follow', async(req,res)=>{
    const{user_ID, artist_ID}=req.body;
    try{
        const user=await User.findById(user_ID);
        if(!user){
            return res.status(404).json({error: 'User not found'});
        }

        const artists=await User.findById(artist_ID);
        if(!artists){
            return res.status(404).json({error: 'Artist not found'});
        }
        //check if the artist is already being followed if not add to list of followed artists
        if(user.artist_details.followed_artists.includes(artist_ID)){
            return res.status(400).json({error: 'User is already following the artist'});
        }
        user.artist_details.followed_artists.push(artist_ID);
        await user.save();

        res.json({success: true, followed_artists: user.artist_details.followed_artists.length});
    }catch(error){
        console.error('Error following artists:', error);
        res.status(500).json({error: 'Internal Server Error'});
    }
});

//unfollow an artist
app.post('/unfollow', async(req,res)=>{
    const{user_ID, artist_ID}=req.body;
    try{
        const user=await User.findById(user_ID);
        if(!user){
            return res.status(404).json({error: 'User not found'});
        }

        user.followed_artists.pull(artist_ID);
        await user.save();

        res.json({success: true, followed_artists: user.followed_artists});
    }catch(error){
        console.error('Error unfollowing artists:', error);
        req.status(500).json({error: 'Internal Server Error'});
    }
})

//to write a review
app.post('/add-review', async(req,res)=>{
    const{artwork_ID, user_ID, review_text}=req.body;
    if (!mongoose.Types.ObjectId.isValid(user_ID)) {
        return res.status(400).json({ error: 'Invalid user ID' });
    }
    try{
        const artwork=await Artwork.findById(artwork_ID);
        if(!artwork){
            return res.status(404).json({error: 'Artwork not found'});
        }

        const user=await User.findById(user_ID);
        if(!user){
            return res.status(404).json({error: 'User not found'});
        }
        //add review
        artwork.reviews.push({user_ID: user._id, review_text});
        await artwork.save();

        if(!user.reviews){
            user.reviews=[];
        }

        console.log('Artwroks', artwork);
        user.reviews.push({artwork_ID: artwork, review_text});
        await user.save();

        if(artwork.artist && artwork.artist.toString()===user._id.toString()){
            return res.status(403).json({error: 'Artists cannot reveiw their own artworks'});
        }
        //res.json({success: true, reviews: user.reviews});
        console.log('Session User ID:', req.session.user_ID);
        res.redirect(`/artwork/${artwork_ID}`);
    }catch(error){
        console.error('Error writing review:', error);
        res.status(500).json({error: 'Internal Server Error'});
    }
});


//to like a post
app.post('/like-artwork', async(req,res)=>{
    const user_ID=getSessionUserID(req);
    const{artwork_ID}=req.body;
    console.log('User ID:', user_ID);
    try{
        if (!user_ID) {
            return res.status(401).json({ error: 'User not authenticated' });
        }

        const artwork=await Artwork.findById(artwork_ID);
        if(!artwork){
            return res.status(404).json({error: 'Artwork not found'});
        }

        const user=await User.findById(user_ID);
        if(!user){
            return res.status(404).json({error: 'User not found'});
        }
        //artwork.likes+=1;
        if(!artwork.likes){
            artwork.likes=[];
        }

        artwork.likes.push(user._id);
        await artwork.save();

        user.liked_artworks.push(artwork);
        await user.save();

        console.log('Artwork', artwork);
        console.log('User', user);
        if(artwork.artist && artwork.artist.toString()===user._id.toString()){
            return res.status(403).json({error: 'Artists cannot like their own artworks'});
        }
        res.redirect(`/artwork/${artwork_ID}`);



    }catch(error){
        console.error('Error liking artwork', error);
        res.status(500).json({error: 'Internal Server Error'});
    }
});

//get users reviews
app.get('/reviews/:user_ID', async(req,res)=>{
    const{user_ID}=req.params;
    try{
        const user=await User.findById(user_ID).populate('reviews.artworkID');
        if(!user){
            return res.status(404).json({error: 'User not found'});
        }
        res.json({reviews: user.reviews});
    }catch(error){
        console.error('Error getting user reviews:', error);
        res.status(500).json({error: 'Internal Server Error'});
    }
});

//get users liked artworks
app.get('/liked-artworks/:user_ID', async(req,res)=>{
    const{user_ID}=req.params;
    try{
        const user=await User.findById(user_ID).populate('reviews.artworkID');
        if(!user){
            return res.status(404).json({error: 'User not found'});
        }
        res.json({reviews: user.reviews});
    }catch(error){
        console.error('Error getting user reviews:', error);
        res.status(500).json({error: 'Internal Server Error'});
    }
});

// Get user's liked artworks
app.get('/liked-artworks/:user_ID', async (req, res) => {
    const { user_ID } = req.params;

    try {
        const user = await User.findById(user_ID).populate('likedArtworks');
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json({ likedArtworks: user.likedArtworks });
    } catch (error) {
        console.error('Error getting liked artworks:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

//to remove a users review
app.post('/remove-review', async (req,res)=>{
    const{user_ID, artwork_ID}=req.body;
    try{
        const user=await User.findById(user_ID);
        if(!user){
            return res.status(404).json({error: 'User not found'});
        }
        user.reviews=user.reviews.filter(review=>review.artwork_ID.toString()!=artwork_ID);
        await user.save();

        //res.json({success: true, reviews: user.review});
        res.redirect(`/user/${user_ID}`);
    }catch (error) {
        console.error('Error removing reviews:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

//to remove a users like
app.post('/remove-like', async (req,res)=>{
    const{user_ID, artwork_ID}=req.body;
    try{
        const user=await User.findById(user_ID);
        if(!user){
            return res.status(404).json({error: 'User not found'});
        }
        user.liked_artworks=user.liked_artworks.filter(liked_artworks=>liked_artworks.toString()!=artwork_ID);
        await user.save();
       // res.json({success: true, reviews: user.review});
       res.redirect(`/user/${user_ID}`);
    }catch (error) {
        console.error('Error removing like:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

//to get user's notifications
app.get('/notifications/:user_ID', async (req,res)=>{
    const{user_ID}=req.params;
    try{
        const user=await User.findById(user_ID);
        if(!user){
            return res.status(404).json({error: 'User not found'});
        }
        res.json({notifications: user.notifications});
    }catch(error){
        console.error('Error getting user notifications:', error);
        res.status(500).json({error: 'Internal Server Error'});
    }
});

//to mark notifications as read
app.post('/mark-as-read', async(req,res)=>{
    const{user_ID, notification_ID}=req.body;
    try{
        const user=await User.findById(user_ID);
        if(!user){
            return res.status(404).json({error: 'User not found'});
        }

        const notification=user.notification.id(notification_ID);
        if(!notification){
            return res.status(404).json({error: 'Notification not found'});
        }
        notification.read=true;
        await user.save();

        res.json({success: true, notifications: user.notifications});
    }catch(error){
        console.error('Error marking notifications as read:', error);
        res.status(500).json({error: 'Internal Server Error'});
    }
})

app.get('/artwork', async(req,res)=>{
    try{
        const page=parseInt(req.query.page) ||1;
        const page_size=parseInt(req.query.page_size) || 10;


        const artworks = await Artwork.find()
            .skip((page - 1) * page_size)
            .limit(page_size);

        console.log(artworks);
        res.render('artworkList', {artworks, page, page_size});
    }catch(error){
        console.error('Error getting artwork list:', error);
        res.status(500).json({error: 'Internal Server Error' });
    }
});


//get artwork details
app.get('/artwork/:artwork_ID', async(req,res)=>{
    const {artwork_ID} =req.params;
    console.log(req.session);
    try{
        const artwork=await Artwork.findById(artwork_ID).populate('artist_id reviews.user');
        if(!artwork){
            return res.status(404).json({error: 'Artwork not found'});
        }
        //await artwork.populate('artist').execPopulate();
        console.log(artwork)
        res.render('artwork_details', {artwork, session:req.session});
    }catch(error){
        console.error('Error getting artwork details:', error);
        res.status(500).json({error: 'Internal Server Error'});
    }
});


//get artist details
app.get('/artist/:artist_ID', async (req,res)=>{
    const {artist_ID} =req.params;
    console.log('Artist ID:', artist_ID);

    try{
        //console.log(await Artist.find());
        const artists=await User.findById(artist_ID)
            .populate({
                path:'created_artworks',
                model: 'Artwork',
            })
            .populate('hosted_workshops');

        console.log("Artist",artists);
        
        if(!artists){
            return res.status(400).json({error: 'Artist not found'});
        }
        //console.log('Created Artworks:', artists.created_artworks);
        res.render('artist_profile', {artists});
    }catch(error){
        console.error('Error getting artist details:', error);
        res.status(500).json({error: 'Internal Server Error'});
    }
});


//search for artworks
app.get('/search', async(req,res)=>{
    const{query, page=1, page_size=10}=req.query;
    try{
        const regex=new RegExp(query, 'i');
        const results=await Artwork.find({
            $or:[
                {Title: regex},
                {Artist_Name: regex},
                {Category: regex},
            ],
        })
            .skip((page-1)*page_size)
            .limit(parseInt(page_size));
        //res.json({results});
        res.render('search_results', {results});
    }catch(error){
        console.error('Error searching for artworks:', error);
        res.status(500).json({error: 'internal Server Error'});
    }
});

app.get('/add-artwork', (req,res)=>{
    res.render('add-artwork');
});

// app.post('/add-artwork', async(req,res)=>{
//     const{user_ID, artwork_data}=req.body;

//     try{
//         const new_artwork=new Artwork({
//             ...artwork_data,
//             artist_id: user_ID,
//         });
//         await new_artwork.save();
//         res.json({success: true, message: 'Artwork added successfully'});
//     }catch(error){
//         console.error('Error adding artwork:', error);
//         res.status(500).json({success:false, message: 'Internal Server Error'});
//     }
// });

app.post('/add-artwork', async(req,res)=>{
    const{user_ID}=req.session;

      
    const {
        Title,
        Artist_Name,
        Year,
        Category,
        Medium,
        Description,
        Poster,
        artist_ID
    } = req.body;
    try {
        // Create and save the artwork
        const new_artwork = new Artwork({
            Title,
            Artist_Name,
            Year,
            Category,
            Medium,
            Description,
            Poster,
            artist_ID: user_ID,
        });
        if (artist_ID) {
            // Make the query to retrieve artist details
          } else {
            // Handle the case where the artistId is undefined
            console.error("Artist ID is undefined");
            // Add any additional error handling or return an appropriate response
          }
        await new_artwork.save();
        res.redirect(`/artist/${user_ID}`);
    } catch(error){
        console.error('Error adding artwork:', error);
        res.status(500).json({success:false, message: 'Internal Server Error'});
    }
});

//to get artwork when searching
app.get('/artwork/:index', async(req,res)=>{
    const{index}=req.params;
    try{
        const artwork=await Artwork.findOne({index});
        if(!artwork){
            return res.status(404).json({error: 'Artwork not found'});
        }
        res.json({artwork});
    }catch(error){
        console.error('Error gettinf artwork:', error);
        res.status(500).json({error: 'Internal Sever Error'});
    }
});

//to create workshop
app.post('/create-workshop', async(req,res)=>{
    const{title, description, date, location}=req.body;
    try{
        const new_workshop=new Workshop({
            title,
            description,
            date,
            location,
        });
        await new_workshop.save();
        res.json({success:true, workshop: new_workshop});
    }catch(error){
        console.error('Error creating workshop', error);
        res.status(500).json({error: 'Internal Server Error'});
    }   
});

//to enroll in a workshop
app.post('/enroll-in-workshop', async(req,res)=>{
    const{workshop_ID}=req.body;
    const{user_ID}=req.session;

    try{
        const user=await User.findById(user_ID);
        if(!user){
            return res.status(404).json({error: 'User not found'});
        }

        const workshop=await Workshop.findById(workshop_ID);
        if(!workshop){
            return res.status(400).json({error: 'User is already enrolled in the workshop'});
        }

        user.enrolled_workshops.push(workshop_ID);
        await user.save();

        workshop.participants.push(user_ID);
        await workshop.save();

        res.json({success: true});
    }catch(error){
        console.error('Error during workshop enrollment', error);
        res.status(500).json({error: 'Internal Server Error'});
    }
});


//adding workshop
app.post('/add-workshop', async(req,res)=>{
    const{user_ID, title}=req.body;
    try{
        const user=await User.findById(user_ID);
        if(!user || user.role!='artist'){
            return res.status(403).json({error: 'Unauthorized'});
        }

        const new_workshop=new Workshop({
            title,
            artist: user_ID,
        });
        await new_workshop.save();

        user.artist_details.workshops.push(new_workshop._id);
        await user.save();

        res.json({success: true, workshop: new_workshop});
    }catch(error){
        console.error('Error adding workshops', error);
        res.status(500).json({error:'Internal Server Error'});
    }
});

app.get('/session', (req,res)=>{
    console.log('Session:', req.session);
    res.json({user_ID: req.session.user_ID});
});


app.listen(port, ()=>{
    console.log(`Server is running on http://localhost:${port}`)
});


