
const express = require('express');
const path = require('path');
const fs = require('fs');
const studentRoutes = require('./routes/students');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const environment = process.env.NODE_ENV || 'development';

const environmentDetails = {
    development: {
        name: 'Development',
        description: 'Development environment'
    },
    test: {
        name: 'Testing',
        description: 'Automated API testing environment'
    },
    production: {
        name: 'Production',
        description: 'Live student management environment'
    }
};

app.get('/api/environment', (req, res) => {
    res.json({
        environment,
        details: environmentDetails[environment] ||
            environmentDetails.development
    });
});

app.get('/api/test-report', (req, res) => {
    const reportPath = path.join(
        __dirname,
        'test-results',
        'newman-report.json'
    );

    if (!fs.existsSync(reportPath)) {
        return res.json({ available: false });
    }

    const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
    const assertions = report.run.stats.assertions;

    res.json({
        available: true,
        total: assertions.total,
        passed: assertions.total - assertions.failed,
        failed: assertions.failed,
        executions: report.run.executions.map(item => ({
            name: item.item.name,
            passed: item.assertions.filter(
                a => a.assertion && !a.error
            ).length,
            failed: item.assertions.filter(a => a.error).length
        }))
    });
});

app.get('/health', (req, res) => {
    res.json({
        status: 'UP',
        environment,
        application: 'Student Management System'
    });
});

app.use('/api/students', studentRoutes);

app.listen(PORT, '0.0.0.0', () => {
    console.log(
        `Student Management System running in ${environment} on port ${PORT}`
    );
});

