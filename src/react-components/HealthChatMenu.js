// import React, { useState } from 'react';
// import 'bootstrap/dist/css/bootstrap.min.css';
// import './HealthchatmenuStyle.css';
// const ChatComponent = ({ onClose }) => {
//   const [messages, setMessages] = useState([]);
//   const [newMessage, setNewMessage] = useState('');

//   const handleSendMessage = () => {
//     if (newMessage.trim()) {
//       setMessages([...messages, newMessage]);
//       setNewMessage('');
//     }
//   };

//   const handleKeyPress = (event) => {
//     if (event.key === 'Enter') {
//       handleSendMessage();
//     }
//   };

//   return (
//     <div className="card chat-window">
//       <div className="card-header">
//         Chat
//         <button className="close-btn" onClick={onClose}>&times;</button>
//       </div>
//       <div className="card-body">
//         <div className="messages">
//           {messages.map((message, index) => (
//             <div key={index} className={`message ${index % 2 === 0 ? 'self' : 'other'}`}>
//               {message}
//             </div>
//           ))}
//         </div>
//       </div>
//       <div className="card-footer">
//         <div className="input-group">
//           <input
//             type="text"
//             className="form-control"
//             value={newMessage}
//             onChange={(e) => setNewMessage(e.target.value)}
//             onKeyPress={handleKeyPress}
//             placeholder="Type a message..."
//           />
//         </div>
//       </div>
//     </div>
//   );
// };
// export default ChatComponent;


import 'regenerator-runtime/runtime';
import React, { useState } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import './HealthchatmenuStyle.css';
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';
import { FaMicrophone } from 'react-icons/fa';

const ChatComponent = ({ onClose }) => {
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [isListening, setIsListening] = useState(false);

    const { transcript, resetTranscript, browserSupportsSpeechRecognition } = useSpeechRecognition();

    if (!browserSupportsSpeechRecognition) {
        return <span>Browser doesn't support speech recognition.</span>;
    }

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

    const handleMicrophonePress = () => {
        SpeechRecognition.startListening({ continuous: true });
        setIsListening(true);
    };

    const handleMicrophoneRelease = () => {
        SpeechRecognition.stopListening();
        setIsListening(false);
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
                        onMouseDown={handleMicrophonePress}
                        onMouseUp={handleMicrophoneRelease}
                    >
                        <FaMicrophone />
                    </button>
                </div>
                <div className="transcript">
                    {transcript && <p>Transcript: {transcript}</p>}
                </div>
            </div>
        </div>
    );
};

export default ChatComponent;