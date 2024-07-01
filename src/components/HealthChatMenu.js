// // src/ChatComponent.js
// import React, { useState } from 'react';
// import 'bootstrap/dist/css/bootstrap.min.css';
// import './HelathChatMenuStyle.css';

// const ChatComponent = () => {
//     const [isOpen, setIsOpen] = useState(false);
//     const [messages, setMessages] = useState([]);
//     const [newMessage, setNewMessage] = useState('');

//     const toggleChat = () => {
//         setIsOpen(!isOpen);
//     };

//     const handleSendMessage = () => {
//         if (newMessage.trim()) {
//             setMessages([...messages, newMessage]);
//             setNewMessage('');
//         }
//     };

//     const handleKeyPress = (event) => {
//         if (event.key === 'Enter') {
//             handleSendMessage();
//         }
//     };

//     return (
//         <div>
//             <button className="btn btn-primary" onClick={toggleChat}>
//                 {isOpen ? 'Close Chat' : 'Open Chat'}
//             </button>
//             {isOpen && (
//                 <div className="card chat-window">
//                     <div className="card-header">
//                         Chat
//                         <button className="close-btn" onClick={toggleChat}>&times;</button>
//                     </div>
//                     <div className="card-body">
//                         <div className="messages">
//                             {messages.map((message, index) => (
//                                 <div key={index} className={`message ${index % 2 === 0 ? 'self' : 'other'}`}>
//                                     {message}
//                                 </div>
//                             ))}
//                         </div>
//                     </div>
//                     <div className="card-footer">
//                         <div className="input-group">
//                             <input
//                                 type="text"
//                                 className="form-control"
//                                 value={newMessage}
//                                 onChange={(e) => setNewMessage(e.target.value)}
//                                 onKeyPress={handleKeyPress}
//                                 placeholder="Type a message..."
//                             />
//                             <button className="btn btn-success" onClick={handleSendMessage}>
//                                 Send
//                             </button>
//                         </div>
//                     </div>
//                 </div>
//             )}
//         </div>
//     );
// };

// export default ChatComponent;

import React, { useState } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import './HelathChatMenuStyle.css';
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';
import { FaMicrophone } from 'react-icons/fa';

const ChatComponent = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [isListening, setIsListening] = useState(false);

    const { transcript, resetTranscript, browserSupportsSpeechRecognition } = useSpeechRecognition();

    if (!browserSupportsSpeechRecognition) {
        return <span>Browser doesn't support speech recognition.</span>;
    }

    const toggleChat = () => {
        setIsOpen(!isOpen);
    };

    const handleSendMessage = (message) => {
        if (message.trim()) {
            setMessages([...messages, message]);
            setNewMessage('');
            resetTranscript();
        }
    };

    const handleKeyPress = (event) => {
        if (event.key === 'Enter') {
            handleSendMessage(newMessage);
        }
    };

    const startListening = () => {
        setIsListening(true);
        SpeechRecognition.startListening({ continuous: true });
    };

    const stopListening = () => {
        setIsListening(false);
        SpeechRecognition.stopListening();
    };

    const handleMicrophoneClick = () => {
        if (isListening) {
            stopListening();
        } else {
            startListening();
        }
    };

    return (
        <div>
            <button className="btn btn-primary" onClick={toggleChat}>
                {isOpen ? 'Close Chat' : 'Open Chat'}
            </button>
            {isOpen && (
                <div className="card chat-window">
                    <div className="card-header">
                        Chat
                        <button className="close-btn" onClick={toggleChat}>&times;</button>
                    </div>
                    <div className="card-body">
                        <div className="messages">
                            {messages.map((message, index) => (
                                <div key={index} className={`message ${index % 2 === 0 ? 'self' : 'other'}`}>
                                    {message}
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="card-footer">
                        <div className="input-group">
                            <input
                                type="text"
                                className="form-control"
                                value={newMessage}
                                onChange={(e) => setNewMessage(e.target.value)}
                                onKeyPress={handleKeyPress}
                                placeholder="Type a message..."
                            />
                            <button className="btn btn-success" onClick={() => handleSendMessage(newMessage || transcript)}>
                                Send
                            </button>
                            <button
                                className={`btn btn-info ${isListening ? 'active' : ''}`}
                                onMouseDown={startListening}
                                onMouseUp={stopListening}
                                onTouchStart={startListening} // For touch devices
                                onTouchEnd={stopListening}    // For touch devices
                            >
                                <FaMicrophone />
                            </button>
                        </div>
                        <div className="transcript">
                            {transcript && <p>Transcript: {transcript}</p>}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ChatComponent;
