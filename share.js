function shareScore() {
    const score = document.getElementById('finalScore').textContent;
    const distance = document.getElementById('finalDistance').textContent;
    const url = `${location.origin}/challenge?score=${score}&distance=${distance}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(() => {
            alert('Share link copied to clipboard!');
        });
    } else {
        const temp = document.createElement('textarea');
        temp.value = url;
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        document.body.removeChild(temp);
        alert('Share link copied to clipboard!');
    }
}

function challengeFriend() {
    const score = document.getElementById('finalScore').textContent;
    const distance = document.getElementById('finalDistance').textContent;
    const url = `${location.origin}/challenge?score=${score}&distance=${distance}&opponent=${encodeURIComponent(document.title)}`;
    window.location.href = url;
}
