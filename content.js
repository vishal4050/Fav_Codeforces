const problemTitleElement = document.querySelector(".problem-statement .title"); // Or your new selector
const API_URL = 'http://localhost:3000/api/problems';

if (problemTitleElement) {
  const favButton = document.createElement("button");
  favButton.innerText = "⭐ Save to Cloud";
  favButton.style.marginLeft = "15px";
  favButton.style.cursor = "pointer";
  problemTitleElement.appendChild(favButton);

  // --- NEW: Check login status and problem state on page load ---
  chrome.storage.local.get(['token'], (result) => {
    const token = result.token;
    if (!token) {
      // If user is not logged in, disable the button
      favButton.innerText = "Login to Save";
      favButton.disabled = true;
      return; // Stop here if not logged in
    }

    // If logged in, fetch all saved problems to check the current one
    fetch(API_URL, {
      headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(res => res.json())
    .then(savedProblems => {
      const isAlreadySaved = savedProblems.some(p => p.url === window.location.href);
      if (isAlreadySaved) {
        favButton.innerText = "✅ Already Saved";
        favButton.disabled = true;
      }
    })
    .catch(error => console.error("Error checking initial problem status:", error));
  });


  // --- Event Listener for Clicking the Button ---
  favButton.addEventListener("click", () => {
    chrome.storage.local.get(['token'], (result) => {
      const token = result.token;

      if (!token) {
        favButton.innerText = "Please Login!";
        favButton.style.backgroundColor = 'orange';
        return;
      }

      const problem = {
        name: problemTitleElement.innerText.split("\n")[0],
        url: window.location.href
      };

      fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(problem),
      })
      .then(response => {
        if (response.status === 409) {
          favButton.innerText = "✅ Already Saved";
          favButton.disabled = true;
          return;
        }
        if (!response.ok) {
          throw new Error(`Network response was not ok, status: ${response.status}`);
        }
        return response.json();
      })
      .then(data => {
        if (data) {
          console.log('Success! Problem saved:', data);
          favButton.innerText = "🌟 Saved!";
          favButton.disabled = true;
        }
      })
      .catch((error) => {
        console.error('Error:', error);
        favButton.innerText = "Error!";
        favButton.style.backgroundColor = 'red';
      });
    });
  });

} else {
  console.log("CF Favorites Extension: Could not find the title element to attach the button.");
}