// filter.js
// Centralized filter state for the dashboard

const dashboardState = {
    sex: 'All',
    ageGroup: 'All',
    roadUser: 'All'
};

function getSelectedSex() {
    return dashboardState.sex;
}

function getSelectedAgeGroup() {
    return dashboardState.ageGroup;
}

function getSelectedRoadUser() {
    return dashboardState.roadUser;
}

function getSelectedFilters() {
    return { ...dashboardState };
}

function dispatchFilterChange() {
    const filterEvent = new CustomEvent('dashboard-filter-changed', {
        detail: getSelectedFilters()
    });
    document.dispatchEvent(filterEvent);
}

function initFilterControls() {
    const sexSelect = document.getElementById('sex-filter');
    const ageGroupSelect = document.getElementById('age-group-filter');
    const roadUserSelect = document.getElementById('road-user-filter');
    const resetButton = document.getElementById('reset-filter');
    if (!sexSelect || !ageGroupSelect || !roadUserSelect || !resetButton) return;

    sexSelect.value = dashboardState.sex;
    ageGroupSelect.value = dashboardState.ageGroup;
    roadUserSelect.value = dashboardState.roadUser;

    sexSelect.addEventListener('change', event => {
        dashboardState.sex = event.target.value;
        dispatchFilterChange();
    });

    ageGroupSelect.addEventListener('change', event => {
        dashboardState.ageGroup = event.target.value;
        dispatchFilterChange();
    });

    roadUserSelect.addEventListener('change', event => {
        dashboardState.roadUser = event.target.value;
        dispatchFilterChange();
    });

    resetButton.addEventListener('click', () => {
        dashboardState.sex = 'All';
        dashboardState.ageGroup = 'All';
        dashboardState.roadUser = 'All';
        sexSelect.value = dashboardState.sex;
        ageGroupSelect.value = dashboardState.ageGroup;
        roadUserSelect.value = dashboardState.roadUser;
        dispatchFilterChange();
    });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initFilterControls);
} else {
    initFilterControls();
}
