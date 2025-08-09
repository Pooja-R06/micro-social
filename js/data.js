// data.js — seed + storage helpers
function seedData() {
  const seed = [
    { username:'alice', display:'Alice', avatar:'🌸', password:'alice', bio:'Designer', posts:[
        { id: Date.now()+1, content:'Hello from Alice!', likes:[], comments:[] }
      ], followers:['nova'], following:[] },
    { username:'leo', display:'Leo', avatar:'🦁', password:'leo', bio:'Frontend tinkerer', posts:[
        { id: Date.now()+2, content:'Playing with CSS animations', likes:[], comments:[] }
      ], followers:[], following:[] },
    { username:'nova', display:'Nova', avatar:'🚀', password:'nova', bio:'Always learning', posts:[], followers:[], following:[] }
  ];
  localStorage.setItem('users', JSON.stringify(seed));
  return seed;
}

function getUsers(){
  return JSON.parse(localStorage.getItem('users') || 'null') || seedData();
}
function saveUsers(u){ localStorage.setItem('users', JSON.stringify(u)); }

function getUserByUsername(username){
  if (!username) return null;
  return getUsers().find(x=> x.username === username);
}
function setLoggedInUser(username){ localStorage.setItem('loggedInUser', username); }
function getLoggedInUser(){ const u = localStorage.getItem('loggedInUser'); return u ? getUserByUsername(u) : null; }
function removeLoggedInUser(){ localStorage.removeItem('loggedInUser'); }
