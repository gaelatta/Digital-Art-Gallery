//serving artworks through creating an account
let user_ID; 
let artwork_ID;

fetch('/register', {
    method: 'POST',

    })
    .then(response=>response.json())
    .then(data=>{
        if(data.success){
            window.location.href='/artwork';
        }else{
            console.error('Registration failed');
        }
    })
    .catch(error=>{
        console.error('Error during registration:', error);
});

//serving artworks through login
fetch('/login', {
    method: 'POST',

    })
    .then(response=>response.json())
    .then(data=>{
        if(data.success){
            window.location.href='/artwork';
        }else{
            console.error('Registration failed');
        }
        console.log(data);
    })
    .catch(error=>{
        console.error('Error during registration:', error);
});

const add_reviewData={
    artwork_ID: `${artwork_ID}`,
    user_ID: `${user_ID}`,
    review_text: `${reviews.review_text}`,
};

fetch('/add-review', {
    method: 'POST',
    headers: {
        'Content-Type' : 'application/json',
    },
    body: JSON.stringify(add_reviewData),  
})
    .then(response=>{
        if(!response.ok){
            throw new Error(`HTTP error! Status: ${response.status}`);
        }
        return response.json();
    })
    .then(data=>{
        console.log('Success:', data);
        window.location.href=`/artwork/${artwork_ID}`;
    })
    .catch(error=>{
        console.error('Error:', error);
    });




//catgeory/medium link
document.addEventListener('DOMContentLoaded', ()=>{
    const category_link=document.querySelectorAll('.category-link');
    const medium_link=document.querySelectorAll('.medium-link');

    const handleClick=(event)=>{
        event.preventDefault();
        const query=event.target.getAttribute('data-query');
        window.location.href=`/search?query=${query}`;
    };

    category_link.forEach(link=>{
        link.addEventListener('click', handleClick);
    });

    medium_link.forEach(link=>{
        link.addEventListener('click', handleClick);
    })
});

//to enroll in workshop
function enrollInWorkshop(workshop_ID){
    fetch('/enroll-in-workshop', {
        method: 'POST',
        headers:{
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({workshop_ID}),
    })
        .then(response=>response.json())
        .then(data=>{
            if(data.success){
                alert('Successfully enrolled')
            }else{
                console.error('Workshop enrollment failed');
            }
        })
        .catch(error=>{
            console.error('Error during workshop enrollment:', error);
        });
}

document.addEventListener('DOMContentLoaded', (event)=>{
    const artist_link=document.getElementById('artist-link');
    if(artist_link){
        artist_link.addEventListener('click', (event)=>{
            event.preventDefault();

            const artist_ID=artist_link.getAttribute('href').split('/').pop();
            window.location.href=`/user/${artist_ID}`;
        });
    }

});

document.addEventListener('DOMContentLoaded', () => {
    const userLink = document.querySelector('a[data-action="getUserID"]');
    if (userLink) {
        userLink.addEventListener('click', (event) => {
            event.preventDefault();

            getUserID();
        });
    }

    getUserID();
});

function getUserID(){
    fetch('/session',{
        method: 'GET',
    })
        .then(response=>response.json())
        .then((data) => {
            console.log(data);
            user_ID = data.user_ID;
            window.location.pathname=`/user/${user_ID}`;
        })
        .catch(error=>{
            console.error('Error getting session data:', error);
        })
}

fetch('/like-artwork', {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
    },
    body: JSON.stringify({artwork_ID:`${artwork_ID}`, user_ID}),
    credentials: 'include',
    })
    .then(response=>response.json())
    .then(data=>console.log(data))
    .catch(error=>console.error('Error:', error));



//followe artist
async function followArtist(){
    const form=document.getElementById('follow');
    const user_ID=form.querySelector('[name="user_ID"]').value;
    const artist_ID=form.querySelector('[name="artist_ID"]').value;

    try{
        const response=await fetch('/follow', {
            method: 'POST',
            headers: {
                'Content-Type':'application/json',
            },
            body: JSON.stringify({user_ID, artist_ID}),
        });

        if(response.ok){
            const result=await response.json()
            console.log(result);

            const follower_count=document.getElementById('follower-count');
            if(follower_count){
                follower_count.innerText=result.followerCount;
            }
            window.location.href=`/artist/${artist_ID}`
        }else{
            console.error('Error following artist:', response.statusText);
        }
    }catch(error){
        console.error('Error following Artist:', error.message);
    }
}


//event listener for the switch button
document.getElementById('switch_accountButton').addEventListener('click', ()=>{
    const user_ID=`${user_ID}`;  //'<%=user._id %>';
    fetch('/switch', {
        method: 'POST',
        headers: {
            'Content-Type':'application/json',
        },
        body: JSON.stringify({user_ID}),
    })
     .then(response=>response.json())
     .then(data=>{
        if(data.promptToAddArtwork){
            document.getElementById('promptToAddArtwork').style.display='block';
        }else{
            console.log('Account switched successfully');
        }
     })
     .catch(error=>{
        console.error('Error switching account:', error);
     });
    //switchAccount(user_ID); 
});

//Event listener for ccanceling the switch
document.getElementById('cancel_switch').addEventListener('click', ()=>{
    document.getElementById('promptToAddArtwork').style.display='none';
});


document.getElementById('add_artworkButton').addEventListener('click', ()=>{
    const user_ID='<%=user._id %>';

    const title=prompt('Enter artwork title:');
    const artist_name=prompt('Enter artist name:');
    const year=prompt('Enter artwork year:');
    const category=prompt('Enter artwork category:');
    const medium=prompt('Enter artwork medium:');
    const description=prompt('Enter artwork description:');
    const poster=prompt('Enter artwork poster URL:');

    const artwork_data={
        Title: title,
        Artist_Name: artist_name,
        Year: year,
        Category: category,
        Medium: medium,
        Description: description,
        Poster: poster,
        artist_id: user_ID,
    };

    fetch('/add-artwork', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({user_ID, artwork_data}),
    })
     .then(response=>response.json())
     .then(data=>{
        if(data.success){
            console.log('Artwork added successfully');
            window.location.reload();
        }else{
            console.error('Artwork addition failed');
        }
     })
     .catch(error=>{
        console.error('Error adding artwork:', error);
     });
});





function addArtwork() {
    // Get form values
    let title = document.getElementById('Title').value;
    let artist_name = document.getElementById('Artist_Name').value;
    let year = document.getElementById('Year').value;
    let category = document.getElementById('Category').value;
    let medium = document.getElementById('Medium').value;
    let description = document.getElementById('Description').value;
    let poster = document.getElementById('Poster').value;

    // Create a new artwork element
    let new_artwork = document.createElement('div');
    new_artwork.innerHTML = `
        <h2>${title}</h2>
        <p>Artist: ${artist_name}</p>
        <p>Year: ${year}</p>
        <p>Category: ${category}</p>
        <p>Medium: ${medium}</p>
        <p>Description: ${description}</p>
        <p>Poster: ${poster}</p>
        <hr>
    `;

    document.addEventListener('DOMContentLoaded', function(){
        const add_artworkForm=document.getElementById('add_artworkForm');
        add_artworkForm.addEventListener('submit', function(event){
            event.preventDefault();
    
            const form_data={
                Title: document.getElementById('Title').value,
                Artist_Name: document.getElementById('Artist_Name').value,
                Year: document.getElementById('Year').value,
                Category: document.getElementById('Category').value,
                Medium: document.getElementById('Medium').value,
                Description: document.getElementById('Description').value,
                Poster: document.getElementById('Poster').value,
            };
    
            fetch('/add-artwork',{
                method: 'POST',
                body: form_data,
            })
            .then(response=>response.json())
            .then(data=>{
                console.log(data);
                window.location.href = `/artist/${user_ID}`
            })
            .catch(error=>{
                console.error('Error adding artwork:', error);
            });
        });
    });
    
    //add-artwork
    fetch(`/artist/${user_ID}`)
    .then(response=>response.json())
    .then(data=>{
    console.log(data)
    })
    .catch(error=>{
    console.error('Error fectching artist details:', error);
    });

    document.getElementById('artworkList').appendChild(new_artwork);
    document.getElementById('add_artworkForm').reset();
}