document.addEventListener('DOMContentLoaded', () => {
  const authView = document.getElementById('auth-view');
  const problemsView = document.getElementById('problems-view');
  const notification = document.getElementById('notification');
  
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  
  const loginButton = document.getElementById('loginButton');
  const registerButton = document.getElementById('registerButton');
  const logoutButton = document.getElementById('logoutButton');
  const favoritesList = document.getElementById('favoritesList');

  const API_BASE_URL = 'http://localhost:3000/api';

  // Function to switch views
  const showProblemsView = () => {
    problemsView.style.display = 'block';
    authView.style.display = 'none';
    loadProblems();
  };

  const showAuthView = () => {
    authView.style.display = 'block';
    problemsView.style.display = 'none';
  };
  
  const showNotification = (message, isError = false) => {
      notification.textContent = message;
      notification.style.color = isError ? 'red' : 'green';
      setTimeout(() => notification.textContent = '', 3000);
  };

  // Check login status when popup opens
  chrome.storage.local.get(['token'], (result) => {
    if (result.token) {
      showProblemsView();
    } else {
      showAuthView();
    }
  });

  // Register Button Logic
  registerButton.addEventListener('click', () => {
    const email = emailInput.value;
    const password = passwordInput.value;
    fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    })
    .then(res => {
        if (!res.ok) throw new Error('Registration failed');
        showNotification('Registration successful! Please log in.');
    })
    .catch(err => showNotification(err.message, true));
  });

  // Login Button Logic
  loginButton.addEventListener('click', () => {
    const email = emailInput.value;
    const password = passwordInput.value;
    fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    })
    .then(res => res.json())
    .then(data => {
      if (data.token) {
        chrome.storage.local.set({ token: data.token }, () => {
          showProblemsView();
        });
      } else {
        throw new Error(data.message || 'Login failed');
      }
    })
    .catch(err => showNotification(err.message, true));
  });

  // Logout Button Logic
  logoutButton.addEventListener('click', () => {
    chrome.storage.local.remove(['token'], () => {
      favoritesList.innerHTML = '';
      showAuthView();
    });
  });

  // Function to load and display saved problems
  function loadProblems() {
    chrome.storage.local.get(['token'], (result) => {
      if (!result.token) return;
      
      fetch(`${API_BASE_URL}/problems`, {
        headers: { 'Authorization': `Bearer ${result.token}` }
      })
      .then(res => res.json())
      .then(problems => {
        favoritesList.innerHTML = ''; // Clear list before adding new items
        if (problems.length === 0) {
          favoritesList.innerHTML = '<li>No problems saved yet!</li>';
          return;
        }
        problems.forEach(problem => {
          const listItem = document.createElement('li');
          const link = document.createElement('a');
          link.href = problem.url;
          link.textContent = problem.name;
          link.target = "_blank";
          listItem.appendChild(link);
          favoritesList.appendChild(listItem);
        });
      })
      .catch(err => console.error(err));
    });
  }
});