async function loadEnvironmentDashboard() {
    try {
        const response = await fetch('/api/environment');
        if (!response.ok) throw new Error('Environment API unavailable');
        const environment = await response.json();
        const type = environment.environment;

        document.getElementById('environmentLabel').textContent = type.toUpperCase() + ' ENVIRONMENT';
        document.getElementById('environmentTitle').textContent = environment.details.name;
        document.getElementById('environmentDescription').textContent = environment.details.purpose;

        const content = document.getElementById('environmentContent');
        if (type === 'test') {
            await loadTestDashboard(content);
            return;
        }

        const icons = type === 'production'
            ? ['🚀', '👨‍🎓', '🔍', '✏️', '📊']
            : ['💻', '🛠️', '✓', '🔗', '❤️'];

        content.innerHTML = `<div class="environment-cards">${
            environment.details.tasks.map((task, index) => `
                <div class="environment-task">
                    <span>${icons[index] || '✓'}</span>
                    <strong>${escapeHTML(task)}</strong>
                    <small>Included in ${escapeHTML(type)} environment</small>
                </div>`).join('')
        }</div>`;
    } catch (error) {
        console.error('Environment dashboard error:', error);
    }
}

async function loadTestDashboard(content) {
    const response = await fetch('/api/test-report');
    const report = await response.json();

    if (!report.available) {
        content.innerHTML = `<div class="environment-task"><span>⏳</span><strong>Waiting for automated tests</strong><small>Test results will appear here after Jenkins runs the Newman test suite.</small></div>`;
        return;
    }

    content.innerHTML = `
        <div class="test-summary">
            <div class="test-stat"><p>Total Assertions</p><h2>${report.total}</h2></div>
            <div class="test-stat"><p>Passed</p><h2 style="color:#20966a">${report.passed}</h2></div>
            <div class="test-stat"><p>Failed</p><h2 style="color:#d94d5d">${report.failed}</h2></div>
        </div>
        <div class="test-list">${report.executions.map(item => `
            <div class="test-item">
                <span>${escapeHTML(item.name)}</span>
                <span class="${item.failed ? 'test-fail' : 'test-pass'}">${item.failed ? 'FAILED' : 'PASSED'} (${item.passed} passed, ${item.failed} failed)</span>
            </div>`).join('')}</div>`;
}

loadEnvironmentDashboard();
