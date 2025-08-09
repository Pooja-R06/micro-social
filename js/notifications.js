// notifications.js — per-user notifications using localStorage + BroadcastChannel
const CHANNEL = new BroadcastChannel('micro-social-channel');

function pushNotification(toUsername, text, meta={}){
  if (!toUsername) return;
  const key = 'notifications_' + toUsername;
  const list = JSON.parse(localStorage.getItem(key) || '[]');
  list.unshift({ id: timeNowId(), text, time: new Date().toISOString(), read:false, meta });
  localStorage.setItem(key, JSON.stringify(list));
  // broadcast update
  CHANNEL.postMessage({ type:'notif', to: toUsername });
}

function getNotificationsFor(username){
  return JSON.parse(localStorage.getItem('notifications_'+username) || '[]');
}

function markNotificationsRead(username){
  const key = 'notifications_' + username;
  const list = JSON.parse(localStorage.getItem(key) || '[]');
  list.forEach(n => n.read = true);
  localStorage.setItem(key, JSON.stringify(list));
}

// when another tab broadcasts, show small toast if it's for current user
CHANNEL.onmessage = (ev) => {
  if (!ev.data) return;
  if (ev.data.type === 'notif') {
    const me = localStorage.getItem('loggedInUser');
    if (me && me === ev.data.to) {
      showToast('New activity');
      // optional: UI refresh handler can read notifications when page checks
    }
  }
};
