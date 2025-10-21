// Temporary mock database for development when MongoDB is not available
const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '../data');
const usersFile = path.join(dataDir, 'users.json');
const issuesFile = path.join(dataDir, 'issues.json');

// Ensure data directory exists
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Initialize files if they don't exist
if (!fs.existsSync(usersFile)) {
  fs.writeFileSync(usersFile, JSON.stringify([], null, 2));
}

if (!fs.existsSync(issuesFile)) {
  fs.writeFileSync(issuesFile, JSON.stringify([], null, 2));
}

class MockDatabase {
  static readUsers() {
    try {
      const data = fs.readFileSync(usersFile, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      return [];
    }
  }

  static writeUsers(users) {
    fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
  }

  static readIssues() {
    try {
      const data = fs.readFileSync(issuesFile, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      return [];
    }
  }

  static writeIssues(issues) {
    fs.writeFileSync(issuesFile, JSON.stringify(issues, null, 2));
  }

  static findUserByEmail(email) {
    const users = this.readUsers();
    return users.find(user => user.email === email);
  }

  static findUserById(id) {
    const users = this.readUsers();
    return users.find(user => user._id === id);
  }

  static createUser(userData) {
    const users = this.readUsers();
    const newUser = {
      _id: Date.now().toString(),
      ...userData,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    users.push(newUser);
    this.writeUsers(users);
    return newUser;
  }

  static createIssue(issueData) {
    const issues = this.readIssues();
    const newIssue = {
      _id: Date.now().toString(),
      ...issueData,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    issues.push(newIssue);
    this.writeIssues(issues);
    return newIssue;
  }

  static findIssues(query = {}) {
    const issues = this.readIssues();
    if (Object.keys(query).length === 0) {
      return issues;
    }
    
    return issues.filter(issue => {
      return Object.keys(query).every(key => {
        if (key === 'userId') {
          return issue.userId === query[key];
        }
        return issue[key] === query[key];
      });
    });
  }
}

module.exports = MockDatabase;
