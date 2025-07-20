// src/constants/mockData.js

export const CONTACTS = [
  { id: '1', name: 'Angel', lastMessage: 'Please help me find a good monitor for t...', time: '02:11', unread: 2, image: require('../../assets/profileDemo.jpg') },
  { id: '2', name: 'Rahul', lastMessage: 'Gacor pisan kang', time: '02:11', unread: 0, image: require('../../assets/profileDemo1.jpg') },
  { id: '3', name: 'Sam', lastMessage: 'Bima : No one can come today?', time: '02:11', unread: 2, image: require('../../assets/profileDemo2.png') },
  { id: '4', name: 'Amal', lastMessage: "You're now an admin", time: '02:11', unread: 0, image: require('../../assets/profileDemo3.png') },
  { id: '5', name: 'Rohit', lastMessage: 'Buy back 10k gallons, top up credit, b...', time: '02:11', unread: 0, image: require('../../assets/profileDemo4.png') },
];

export const initialConversations = {
  'Angel': [
    {id: 'ac1', text: 'Hey, I saw the new project docs.', sender: 'Angel', read: false},
    {id: 'ac2', text: 'Please help me find a good monitor for the design team.', sender: 'Angel', read: false}
  ],
  'Rahul': [{id: 'zd1', text: 'Gacor pisan kang', sender: 'Zaire', read: true}],
  'Sam': [
      {id: 'km1', text: 'Did everyone submit their report?', sender: 'Kelas', read: false},
      {id: 'km2', text: 'Bima : No one can come today?', sender: 'Kelas', read: false}
  ],
  'Amal': [],
  'Rohit': [],
};


export const getCurrentTimeInfo = () => new Date().toLocaleString('en-US', { hour: 'numeric', minute: 'numeric', hour12: true });