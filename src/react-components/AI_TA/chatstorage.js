export const getMessagesFromStorage = () => {
    const savedMessages = sessionStorage.getItem('chatMessages');
    return savedMessages ? JSON.parse(savedMessages) : [];
  };
  
  export const saveMessagesToStorage = (messages) => {
    sessionStorage.setItem('chatMessages', JSON.stringify(messages));
  };
  
  export const clearMessagesFromStorage = () => {
    sessionStorage.removeItem('chatMessages');
  };