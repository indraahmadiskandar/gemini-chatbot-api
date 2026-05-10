const chatForm = document.getElementById('chat-form');
const userInput = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');
const darkModeToggle = document.getElementById('dark-mode-toggle');

// Store conversation history
let conversation = [];

// Initialize dark mode from localStorage
function initDarkMode() {
  const isDarkMode = localStorage.getItem('darkMode') === 'true';
  if (isDarkMode) {
    document.body.classList.add('dark-mode');
    updateDarkModeIcon();
  }
}

// Toggle dark mode
function toggleDarkMode() {
  document.body.classList.toggle('dark-mode');
  const isDarkMode = document.body.classList.contains('dark-mode');
  localStorage.setItem('darkMode', isDarkMode);
  updateDarkModeIcon();
}

// Update dark mode toggle icon
function updateDarkModeIcon() {
  const icon = darkModeToggle.querySelector('i');
  if (document.body.classList.contains('dark-mode')) {
    icon.classList.remove('fa-moon');
    icon.classList.add('fa-sun');
  } else {
    icon.classList.remove('fa-sun');
    icon.classList.add('fa-moon');
  }
}

// Format markdown text to HTML (handles **, *, ``, ***, _)
function formatMarkdown(text) {
  // Create a temporary div to safely work with HTML
  let formatted = text;

  // Handle bold with ** and ***
  formatted = formatted.replace(/\*\*\*(.*?)\*\*\*/g, '<strong><em>$1</em></strong>');
  formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

  // Handle italic with * and _
  formatted = formatted.replace(/\_(.*?)\_/g, '<em>$1</em>');
  formatted = formatted.replace(/\*(.*?)\*/g, '<em>$1</em>');

  // Handle inline code with backticks
  formatted = formatted.replace(/`(.*?)`/g, '<code>$1</code>');

  // Handle line breaks
  formatted = formatted.replace(/\n/g, '<br>');

  return formatted;
}

/**
 * Add a message to the chat UI
 * @param {string} role - 'user' or 'bot'
 * @param {string} text - Message text
 * @returns {HTMLElement} The created message element
 */
function addMessageToChat(role, text) {
  const messageDiv = document.createElement('div');
  messageDiv.className = `message ${role}`;
  
  // Format text only for bot messages (user messages are plain)
  if (role === 'bot') {
    messageDiv.innerHTML = formatMarkdown(text);
  } else {
    messageDiv.textContent = text;
  }
  
  chatBox.appendChild(messageDiv);
  chatBox.scrollTop = chatBox.scrollHeight;
  return messageDiv;
}

/**
 * Add a "Thinking..." placeholder message with animated dots
 * @returns {HTMLElement} The thinking message element (can be updated later)
 */
function addThinkingMessage() {
  const messageDiv = document.createElement('div');
  messageDiv.className = 'message bot thinking';
  messageDiv.id = 'thinking-message';
  
  // Create animated thinking dots
  const dot1 = document.createElement('span');
  dot1.className = 'thinking-dot';
  
  const dot2 = document.createElement('span');
  dot2.className = 'thinking-dot';
  
  const dot3 = document.createElement('span');
  dot3.className = 'thinking-dot';
  
  messageDiv.appendChild(dot1);
  messageDiv.appendChild(dot2);
  messageDiv.appendChild(dot3);
  
  chatBox.appendChild(messageDiv);
  chatBox.scrollTop = chatBox.scrollHeight;
  return messageDiv;
}

// Initialize dark mode on page load
initDarkMode();

// Add ripple effect to buttons on click
function addRippleEffect(event) {
  const button = event.currentTarget;
  const ripple = document.createElement('span');
  const rect = button.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height);
  const x = event.clientX - rect.left - size / 2;
  const y = event.clientY - rect.top - size / 2;

  ripple.style.width = ripple.style.height = size + 'px';
  ripple.style.left = x + 'px';
  ripple.style.top = y + 'px';
  ripple.classList.add('ripple');

  button.appendChild(ripple);

  setTimeout(() => ripple.remove(), 600);
}

// Add ripple listeners to all buttons
document.querySelectorAll('.send-btn, .dark-mode-btn').forEach(btn => {
  btn.addEventListener('click', addRippleEffect);
});

// Add haptic feedback on button click (for mobile devices)
function triggerHapticFeedback() {
  if (navigator.vibrate) {
    navigator.vibrate(10); // 10ms vibration
  }
}

// Dark mode toggle event listener
darkModeToggle.addEventListener('click', () => {
  triggerHapticFeedback();
  toggleDarkMode();
});

/**
 * Handle form submission
 */
chatForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const userMessage = userInput.value.trim();

  // Validate input
  if (!userMessage) {
    return;
  }

  // Haptic feedback for sending message
  triggerHapticFeedback();

  // Add user message to conversation history and display it
  conversation.push({
    role: 'user',
    text: userMessage
  });
  addMessageToChat('user', userMessage);

  // Clear input field
  userInput.value = '';

  // Disable form while processing
  chatForm.querySelector('button').disabled = true;

  // Show thinking message
  const thinkingElement = addThinkingMessage();

  try {
    // Make API call to backend
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        conversation: conversation
      })
    });

    // Check if response status is OK
    if (!response.ok) {
      throw new Error(`Server error: ${response.status} ${response.statusText}`);
    }

    // Parse JSON response
    const data = await response.json();

    // Validate that result exists
    if (!data.result) {
      throw new Error('No response received');
    }

    // Add bot response to conversation history
    conversation.push({
      role: 'model',
      text: data.result
    });

    // Replace thinking message with actual response
    thinkingElement.innerHTML = formatMarkdown(data.result);
    thinkingElement.classList.remove('thinking');

  } catch (error) {
    // Handle any errors (network, parsing, validation, etc.)
    console.error('Error fetching response:', error);

    // Replace thinking message with error message
    thinkingElement.textContent = 'Failed to get response from server.';
    thinkingElement.classList.remove('thinking');
    thinkingElement.classList.add('error');

  } finally {
    // Re-enable form button
    chatForm.querySelector('button').disabled = false;
  }
});
