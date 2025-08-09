/* app.js — main feed: posts, comments, likes, search, profile navigation, suggestions */
document.addEventListener('DOMContentLoaded', () => {
  // auth
  const me = getLoggedInUser();
  if (!me) { location.href = 'login.html'; return; }

  // DOM
  const postText = document.getElementById('postText');
  const postBtn = document.getElementById('postBtn');
  const feedList = document.getElementById('feedList');
  const logoutBtn = document.getElementById('logoutBtn');
  const myProfileBtn = document.getElementById('myProfileBtn');
  const searchInput = document.getElementById('searchInput');

  // wire buttons
  logoutBtn.onclick = ()=> { removeLoggedInUser(); showToast('Logged out'); setTimeout(()=> location.href='login.html',300); };
  myProfileBtn.onclick = ()=> { localStorage.setItem('viewProfile', me.username); location.href = 'profile.html'; };
  postBtn.onclick = createPost;
  searchInput.addEventListener('keydown', (e)=> { if (e.key==='Enter') doSearch(e.target.value.trim()); });

  // render
  renderMeCompact();
  renderSuggestions();
  renderFeed();
  renderActivityList();

  // Allow Enter to submit post (Ctrl+Enter for newline)
  postText.addEventListener('keydown', (e)=> {
    if (e.key==='Enter' && !e.shiftKey) { e.preventDefault(); createPost(); }
  });
});

function getAllUsers(){ return getUsers(); } // alias

/* create post */
function createPost(){
  const me = getLoggedInUser();
  const textEl = document.getElementById('postText');
  const text = textEl.value.trim();
  if (!text) return showToast('Write something first');
  let users = getUsers();
  users = users.map(u=>{
    if (u.username === me.username) {
      u.posts = u.posts || [];
      u.posts.unshift({ id: timeNowId(), content: text, likes: [], comments: [] });
    }
    return u;
  });
  saveUsers(users);
  document.getElementById('postText').value = '';
  showToast('Posted');
  // notify followers
  const followers = getUserByUsername(me.username).followers || [];
  followers.forEach(f => pushNotification(f, `${me.display || me.username} posted: "${text.slice(0,60)}"`));
  renderFeed();
  renderSuggestions();
  renderActivityList();
}

/* render current user compact card */
function renderMeCompact(){
  const me = getLoggedInUser();
  const el = document.getElementById('meCompact');
  if (!el) return;
  el.innerHTML = `<div style="display:flex;gap:12px;align-items:center">
    <div class="avatar">${me.avatar||'🙂'}</div>
    <div>
      <div style="font-weight:700">${escapeHtml(me.display||me.username)}</div>
      <div class="muted small">@${me.username}</div>
    </div>
  </div>`;
  document.getElementById('composerAvatar').textContent = me.avatar || '🙂';
}

/* suggestions */
function renderSuggestions(){
  const me = getLoggedInUser();
  const users = getUsers().filter(u => u.username !== me.username && !(me.following||[]).includes(u.username));
  const container = document.getElementById('suggestions');
  container.innerHTML = users.slice(0,6).map(u=> `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px">
      <div style="display:flex;gap:10px;align-items:center">
        <div class="avatar">${u.avatar||'🙂'}</div>
        <div>
          <div style="font-weight:700">${escapeHtml(u.display||u.username)}</div>
          <div class="muted small">@${u.username}</div>
        </div>
      </div>
      <div><button class="btn" onclick="followUser('${u.username}')">Follow</button></div>
    </div>`).join('') || '<div class="muted small">No suggestions</div>';
}

function followUser(username){
  const me = getLoggedInUser();
  let users = getUsers();
  users = users.map(u=>{
    if (u.username === me.username) { u.following = u.following || []; if (!u.following.includes(username)) u.following.push(username); }
    if (u.username === username) { u.followers = u.followers || []; if (!u.followers.includes(me.username)) u.followers.push(me.username); }
    return u;
  });
  saveUsers(users);
  pushNotification(username, `${me.display||me.username} started following you`, {type:'follow', from:me.username});
  showToast('Followed ' + username);
  renderSuggestions(); renderFeed(); renderActivityList();
}

/* feed rendering */
function renderFeed(){
  const me = getLoggedInUser();
  const users = getUsers();
  let posts = [];
  users.forEach(u=>{
    (u.posts||[]).forEach(p=>{
      posts.push({ id:p.id, author:u.username, display:u.display, avatar:u.avatar, content:p.content, likes:p.likes||[], comments:p.comments||[] });
    });
  });
  posts.sort((a,b)=> b.id - a.id);
  const feed = document.getElementById('feedList');
  feed.innerHTML = posts.map(p => postHtml(p)).join('');
  // wire post user links, like/comment inputs
  qAll('.post-user').forEach(el=> el.addEventListener('click', ()=> {
    const u = el.dataset.user; localStorage.setItem('viewProfile', u); location.href='profile.html';
  }));
  qAll('.like-btn').forEach(b=> b.addEventListener('click', ()=> toggleLike(Number(b.dataset.postId), b.dataset.author)));
  qAll('.comment-input').forEach(inp=> inp.addEventListener('keydown', (e)=> {
    if (e.key==='Enter' && !e.shiftKey) {
      e.preventDefault();
      const text = inp.value.trim(); if (!text) return;
      submitComment(Number(inp.dataset.postId), inp.dataset.author, text);
      inp.value='';
    }
  }));
}

function postHtml(p){
  const likedByMe = (p.likes || []).includes(getLoggedInUser().username);
  return `
  <div class="post card">
    <div class="meta" style="display:flex;gap:12px;align-items:center">
      <div class="avatar">${p.avatar||'🙂'}</div>
      <div style="flex:1">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div>
            <div class="post-user" data-user="${p.author}" style="cursor:pointer;font-weight:700">${escapeHtml(p.display||p.author)}</div>
            <div class="muted small">@${p.author} · ${timeAgo(p.id)}</div>
          </div>
          <div class="muted small">${(p.likes||[]).length} ❤️</div>
        </div>
        <div class="content" style="margin-top:8px">${escapeHtml(p.content)}</div>
      </div>
    </div>

    <div class="actions" style="margin-top:10px">
      <button class="action like-btn" data-post-id="${p.id}" data-author="${p.author}">${ likedByMe ? 'Unlike' : 'Like' }</button>
      <button class="action" onclick="openComments(${p.id}, '${p.author}')">Comments (${(p.comments||[]).length})</button>
      <button class="action" onclick="sharePost(${p.id})">Share</button>
    </div>

    <div id="comments-area-${p.id}" style="margin-top:10px">${ renderCommentsInline(p) }</div>
    <div style="margin-top:8px;display:flex;gap:8px">
      <input class="comment-input" data-post-id="${p.id}" data-author="${p.author}" placeholder="Write a comment..." />
    </div>
  </div>`;
}

function renderCommentsInline(p){
  if (!p.comments || p.comments.length===0) return `<div class="muted small">No comments</div>`;
  return (p.comments || []).slice(-4).map(c => `<div style="padding:6px;border-radius:6px;margin-bottom:6px;background:rgba(255,255,255,0.02)"><strong>@${c.user}</strong> ${escapeHtml(c.text)} <div class="muted small">${timeAgo(new Date(c.time))}</div></div>`).join('');
}

/* like */
function toggleLike(postId, author){
  const me = getLoggedInUser();
  let users = getUsers();
  users = users.map(u=>{
    if (u.username === author) {
      u.posts = (u.posts||[]).map(p=>{
        if (p.id === postId) {
          p.likes = p.likes || [];
          if (p.likes.includes(me.username)) { p.likes = p.likes.filter(x=> x !== me.username); }
          else { p.likes.push(me.username); pushNotification(author, `${me.display||me.username} liked your post`, {type:'like', from:me.username}); }
        }
        return p;
      });
    }
    return u;
  });
  saveUsers(users); renderFeed(); renderActivityList();
}

/* comments */
function submitComment(postId, author, text){
  const me = getLoggedInUser();
  let users = getUsers();
  users = users.map(u=>{
    if (u.username === author) {
      u.posts = (u.posts||[]).map(p=>{
        if (p.id === postId) {
          p.comments = p.comments || [];
          p.comments.push({ id: timeNowId(), user: me.username, text, time: new Date().toISOString() });
        }
        return p;
      });
    }
    return u;
  });
  saveUsers(users);
  pushNotification(author, `${me.display||me.username} commented: "${text.slice(0,60)}"`, {type:'comment', from:me.username});
  renderFeed(); renderActivityList();
}

/* open comments (expand) */
function openComments(postId, author){
  const users = getUsers();
  const u = users.find(x=> x.username === author);
  if (!u) return;
  const p = (u.posts||[]).find(x=> x.id === postId);
  const area = document.getElementById('comments-area-'+postId);
  if (!p || !area) return;
  area.innerHTML = (p.comments||[]).map(c => `<div style="padding:8px;border-radius:8px;margin-bottom:6px;background:rgba(255,255,255,0.02)"><strong>@${c.user}</strong> ${escapeHtml(c.text)} <div class="muted small">${timeAgo(new Date(c.time))}</div></div>`).join('') || '<div class="muted small">No comments</div>';
}

/* share */
function sharePost(id){ navigator.clipboard?.writeText(location.href + '?post=' + id).then(()=> showToast('Link copied')); }

/* search */
function doSearch(q){
  if (!q) { showToast('Type username to search'); return; }
  const found = getUsers().find(u => u.username.toLowerCase() === q.toLowerCase());
  if (!found) { showToast('No user found'); return; }
  localStorage.setItem('viewProfile', found.username);
  location.href = 'profile.html';
}

/* activity list (notifications) */
function renderActivityList(){
  const me = getLoggedInUser();
  if (!me) return;
  const list = getNotificationsFor(me.username) || [];
  const el = document.getElementById('activityList');
  if (!el) return;
  if (list.length === 0) { el.innerHTML = '<div class="muted small">No activity</div>'; return; }
  el.innerHTML = list.slice(0,6).map(n=> `<div style="padding:8px 0;border-bottom:1px dashed rgba(255,255,255,0.03)">${escapeHtml(n.text)}<div class="muted small">${timeAgo(new Date(n.time))}</div></div>`).join('');
}

/* utility: expose for onclick usage */
window.followUser = followUser;
window.openComments = openComments;
window.sharePost = sharePost;
window.toggleLike = toggleLike;
window.doSearch = doSearch;
window.viewProfile = (u)=> { localStorage.setItem('viewProfile', u); location.href='profile.html' };
