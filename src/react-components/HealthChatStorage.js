export const getMessagesFromStorage = () => {
    const savedMessages = localStorage.getItem('chatMessages');
    return savedMessages ? JSON.parse(savedMessages) : [];
  };
  
  export const saveMessagesToStorage = (messages) => {
    localStorage.setItem('chatMessages', JSON.stringify(messages));
  };