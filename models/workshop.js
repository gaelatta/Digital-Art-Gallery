const mongoose=require('mongoose');
const workshop_schema=new mongoose.Schema({
    title:{type: String, required: true},
    description:{type: String, required: true },
    date:{type: Date, required: true },
    location:{type: String, required: true },

});
const Workshop=mongoose.model('workshop', workshop_schema);
module.exports=Workshop;


