// import 'regenerator-runtime/runtime';
// import React, { useState, useEffect, useRef } from 'react';
// import 'bootstrap/dist/css/bootstrap.min.css';
// import './HealthchatmenuStyle.css';
// import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';
// import { FaMicrophone, FaPaperPlane } from 'react-icons/fa';

// const ChatComponent = ({ onClose }) => {
//     const [messages, setMessages] = useState([]);
//     const [newMessage, setNewMessage] = useState('');
//     const [isListening, setIsListening] = useState(false);
//     const textareaRef = useRef(null);

//     const { transcript, resetTranscript, browserSupportsSpeechRecognition } = useSpeechRecognition();

//     useEffect(() => {
//         if (isListening) {
//             setNewMessage(transcript);
//         }
//     }, [transcript, isListening]);

//     useEffect(() => {
//         // Adjust the height of the textarea to fit content
//         if (textareaRef.current) {
//             textareaRef.current.style.height = 'auto';
//             textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
//         }
//     }, [newMessage]);

//     if (!browserSupportsSpeechRecognition) {
//         return <span>Browser doesn't support speech recognition.</span>;
//     }

//     const handleSendMessage = (message) => {
//         if (message.trim()) {
//             setMessages([...messages, { text: message, self: true }]);
//             setNewMessage('');
//             resetTranscript(); // Clear the transcript
//         }
//     };

//     const handleKeyPress = (event) => {
//         if (event.key === 'Enter' && !event.shiftKey) {
//             event.preventDefault();
//             handleSendMessage(newMessage);
//         }
//     };

//     const handleMicrophonePress = () => {
//         setNewMessage(''); // Clear the input message before starting
//         resetTranscript(); // Clear previous transcript
//         SpeechRecognition.startListening({ continuous: true });
//         setIsListening(true);
//     };

//     const handleMicrophoneRelease = () => {
//         SpeechRecognition.stopListening();
//         setIsListening(false);
//         handleSendMessage(transcript); // Send message automatically on release
//         setNewMessage(''); // Clear the message input immediately
//         resetTranscript(); // Clear the transcript immediately
//     };

//     return (
//         <div className="card chat-window">
//             <div className="card-header">
//                 Chat
//                 <button className="close-btn" onClick={onClose}>&times;</button>
//             </div>
//             <div className="card-body">
//                 <div className="messages">
//                     {messages.map((message, index) => (
//                         <div key={index} className={`message ${message.self ? 'self' : 'other'}`}>
//                             {message.text}
//                         </div>
//                     ))}
//                 </div>
//             </div>
//             <div className="card-footer">
//                 <div className="input-group">
//                     <textarea
//                         ref={textareaRef}
//                         className="form-control message-input"
//                         value={newMessage}
//                         onChange={(e) => setNewMessage(e.target.value)}
//                         onKeyPress={handleKeyPress}
//                         placeholder="Type a message..."
//                     />
//                     <div className="input-icons">
//                         <button className="btn btn-success icon-button" onClick={() => handleSendMessage(newMessage)}>
//                             <FaPaperPlane />
//                         </button>
//                         <button
//                             className={`btn btn-info icon-button ${isListening ? 'active' : ''}`}
//                             onMouseDown={handleMicrophonePress}
//                             onMouseUp={handleMicrophoneRelease}
//                         >
//                             <FaMicrophone />
//                         </button>
//                     </div>
//                 </div>
//             </div>
//         </div>
//     );
// };

// export default ChatComponent;
// import 'regenerator-runtime/runtime';
// import React, { useState, useEffect, useRef } from 'react';
// import 'bootstrap/dist/css/bootstrap.min.css';
// import './HealthchatmenuStyle.css';
// import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';
// import { FaMicrophone, FaPaperPlane } from 'react-icons/fa';

// // Import the new storage utility functions
// import { getMessagesFromStorage, saveMessagesToStorage } from './HealthChatStorage';

// const ChatComponent = ({ onClose }) => {
//     const [messages, setMessages] = useState(() => getMessagesFromStorage());
//     const [newMessage, setNewMessage] = useState('');
//     const [isListening, setIsListening] = useState(false);
//     const textareaRef = useRef(null);

//     const { transcript, resetTranscript, browserSupportsSpeechRecognition } = useSpeechRecognition();

//     useEffect(() => {
//         if (isListening) {
//             setNewMessage(transcript);
//         }
//     }, [transcript, isListening]);

//     useEffect(() => {
//         // Adjust the height of the textarea to fit content
//         if (textareaRef.current) {
//             textareaRef.current.style.height = 'auto';
//             textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
//         }
//     }, [newMessage]);

//     // New effect to save messages to storage whenever they change
//     useEffect(() => {
//         saveMessagesToStorage(messages);
//     }, [messages]);

//     if (!browserSupportsSpeechRecognition) {
//         return <span>Browser doesn't support speech recognition.</span>;
//     }

//     const handleSendMessage = (message) => {
//         if (message.trim()) {
//             const newMessages = [...messages, { text: message, self: true }];
//             setMessages(newMessages);
//             setNewMessage('');
//             resetTranscript();
//         }
//     };

//     const handleKeyPress = (event) => {
//         if (event.key === 'Enter' && !event.shiftKey) {
//             event.preventDefault();
//             handleSendMessage(newMessage);
//         }
//     };

//     const handleMicrophonePress = () => {
//         setNewMessage('');
//         resetTranscript();
//         SpeechRecognition.startListening({ continuous: true });
//         setIsListening(true);
//     };

//     const handleMicrophoneRelease = () => {
//         SpeechRecognition.stopListening();
//         setIsListening(false);
//         handleSendMessage(transcript);
//         setNewMessage('');
//         resetTranscript();
//     };

//     return (
//         <div className="card chat-window">
//             <div className="card-header">
//                 Chat
//                 <button className="close-btn" onClick={onClose}>&times;</button>
//             </div>
//             <div className="card-body">
//                 <div className="messages">
//                     {messages.map((message, index) => (
//                         <div key={index} className={`message ${message.self ? 'self' : 'other'}`}>
//                             {message.text}
//                         </div>
//                     ))}
//                 </div>
//             </div>
//             <div className="card-footer">
//                 <div className="input-group">
//                     <textarea
//                         ref={textareaRef}
//                         className="form-control message-input"
//                         value={newMessage}
//                         onChange={(e) => setNewMessage(e.target.value)}
//                         onKeyPress={handleKeyPress}
//                         placeholder="Type a message..."
//                     />
//                     <div className="input-icons">
//                         <button className="btn btn-success icon-button" onClick={() => handleSendMessage(newMessage)}>
//                             <FaPaperPlane />
//                         </button>
//                         <button
//                             className={`btn btn-info icon-button ${isListening ? 'active' : ''}`}
//                             onMouseDown={handleMicrophonePress}
//                             onMouseUp={handleMicrophoneRelease}
//                         >
//                             <FaMicrophone />
//                         </button>
//                     </div>
//                 </div>
//             </div>
//         </div>
//     );
// };

// export default ChatComponent;




import 'regenerator-runtime/runtime';
import React, { useState, useEffect, useRef } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import './HealthchatmenuStyle.css';
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';
import { FaMicrophone, FaPaperPlane } from 'react-icons/fa';

import { getMessagesFromStorage, saveMessagesToStorage } from './HealthChatStorage';

const ChatComponent = ({ onClose }) => {
    const [messages, setMessages] = useState(() => getMessagesFromStorage());
    const [newMessage, setNewMessage] = useState('');
    const [isListening, setIsListening] = useState(false);
    const textareaRef = useRef(null);

    const { transcript, resetTranscript, browserSupportsSpeechRecognition } = useSpeechRecognition();

    useEffect(() => {
        if (isListening) {
            setNewMessage(transcript);
        }
    }, [transcript, isListening]);

    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
        }
    }, [newMessage]);

    useEffect(() => {
        saveMessagesToStorage(messages);
    }, [messages]);

    if (!browserSupportsSpeechRecognition) {
        return <span>Browser doesn't support speech recognition.</span>;
    }

    const handleSendMessage = (message) => {
        if (message.trim()) {
            const newMessages = [...messages, { text: message, self: true }];
            setMessages(newMessages);
            setNewMessage('');
            resetTranscript();
        }
    };

    const handleKeyPress = (event) => {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            handleSendMessage(newMessage);
        }
    };

    const handleMicrophoneToggle = () => {
        if (isListening) {
            SpeechRecognition.stopListening();
            setIsListening(false);
            handleSendMessage(transcript);
            setNewMessage('');
            resetTranscript();
        } else {
            setNewMessage('');
            resetTranscript();
            SpeechRecognition.startListening({ continuous: true });
            setIsListening(true);
        }
    };

    return (
        <div className="card chat-window">
            <div className="card-header">
                Chat
                <button className="close-btn" onClick={onClose}>&times;</button>
            </div>
            <div className="card-body">
                <div className="messages">
                    {messages.map((message, index) => (
                        <div key={index} className={`message ${message.self ? 'self' : 'other'}`}>
                            {message.text}
                        </div>
                    ))}
                </div>
            </div>
            <div className="card-footer">
                <div className="input-group">
                    <textarea
                        ref={textareaRef}
                        className="form-control message-input"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder="Type a message..."
                    />
                    <div className="input-icons">
                        {newMessage.trim() ? (
                            <button className="btn btn-success icon-button" onClick={() => handleSendMessage(newMessage)}>
                                <FaPaperPlane />
                            </button>
                        ) : (
                            <button
                                className={`btn btn-info icon-button ${isListening ? 'active' : ''}`}
                                onClick={handleMicrophoneToggle}
                            >
                                <FaMicrophone />
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ChatComponent;