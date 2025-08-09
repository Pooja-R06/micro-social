/* profile.js — render the profile page and handle follow/delete */
document.addEventListener('DOMContentLoaded', ()=> {
  const me = getLoggedInUser();
  if (!me) { location.href = 'login.html'; return; }
  const backBtn = document.getElementById('backBtn');
  const logoutBtn = document.getElementById('logoutBtn');
  backBtn.onclick = ()=> location.href = 'index.html';
  logoutBtn.onclick = ()=> { removeLoggedInUser(); location.href='login.html'; };

  const view = localStorage.getItem('viewProfile') || me.username;
  const profile = getUserByUsername(view);
  if (!profile) { showToast('User not found'); location.href='index.html'; return; }

  // fill basic info
  document.getElementById('profileAvatar').textContent = profile.avatar || '🙂';
  document.getElementById('profileName').textContent = '@' + profile.username;
  document.getElementById('profileBio').textContent = profile.bio || '';
  document.getElementById('postCount').textContent = (profile.posts||[]).length;
  document.getElementById('followerCount').textContent = (profile.followers||[]).length;
  document.getElementById('followingCount').textContent = (profile.following||[]).length;

  // actions
  const actions = document.getElementById('profileActions');
  actions.innerHTML = '';
  if (profile.username === me.username) {
    const editBtn = document.createElement('button'); editBtn.className='btn ghost'; editBtn.textContent='Edit'; editBtn.onclick = editProfile;
    const delBtn = document.createElement('button'); delBtn.className='btn danger'; delBtn.textContent='Delete'; delBtn.onclick = deleteAccount;
    actions.appendChild(editBtn); actions.appendChild(delBtn);
  } else {
    const isFollowing = (profile.followers||[]).includes(me.username);
    const btn = document.createElement('button'); btn.className='btn'; btn.textContent = isFollowing ? 'Unfollow' : 'Follow';
    btn.onclick = ()=> toggleFollow(profile.username);
    actions.appendChild(btn);
  }

  renderProfilePosts(profile);
});

function renderProfilePosts(profile){
  const postsDiv = document.getElementById('profilePosts');
  postsDiv.innerHTML = (profile.posts||[]).map(p=> `
    <div class="post card">
      <div class="muted small">${timeAgo(p.id)}</div>
      <div style="margin-top:6px">${escapeHtml(p.content)}</div>
      <div class="muted small" style="margin-top:6px">${(p.comments||[]).length} comments · ${(p.likes||[]).length} likes</div>
    </div>
  `).join('') || '<div class="muted small">No posts</div>';
}

function toggleFollow(username){
  const me = getLoggedInUser();
  let users = getUsers();
  users = users.map(u=>{
    if (u.username === username) {
      u.followers = u.followers || [];
      if (u.followers.includes(me.username)) u.followers = u.followers.filter(x=> x !== me.username);
      else u.followers.push(me.username);
    }
    if (u.username === me.username) {
      u.following = u.following || [];
      if (u.following.includes(username)) u.following = u.following.filter(x=> x !== username);
      else u.following.push(username);
    }
    return u;
  });
  saveUsers(users);
  pushNotification(username, `${me.display || me.username} ${ getUserByUsername(username).followers.includes(me.username) ? 'started following you' : 'unfollowed you' }`);
  showToast('Updated');
  setTimeout(()=> location.reload(), 300);
}

function editProfile(){
  const me = getLoggedInUser();
  const newDisplay = prompt('Display name', me.display) || me.display;
  const newBio = prompt('Bio', me.bio || '') || me.bio;
  const users = getUsers().map(u => {
    if (u.username === me.username) { u.display = newDisplay; u.bio = newBio; }
    return u;
  });
  saveUsers(users);
  showToast('Profile updated');
  setTimeout(()=> location.reload(), 300);
}

function deleteAccount(){
  if (!confirm('Delete account permanently?')) return;
  const me = getLoggedInUser();
  let users = getUsers();
  // remove follow links
  users.forEach(u => {
    u.followers = (u.followers||[]).filter(x=> x !== me.username);
    u.following = (u.following||[]).filter(x=> x !== me.username);
  });
  // remove user
  users = users.filter(u => u.username !== me.username);
  saveUsers(users);
  removeLoggedInUser();
  showToast('Account deleted');
  setTimeout(()=> location.href='signup.html', 700);
}
