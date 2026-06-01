// kpi.js
// Load KPIs from injurypublication.csv (filter Cause of injury === "Traffic" and year 2019)

function getSelectedFiltersOrDefault() {
    return typeof getSelectedFilters === 'function' ? getSelectedFilters() : { sex: 'All', ageGroup: 'All', roadUser: 'All' };
}

async function loadKpis() {
    const container = document.getElementById('kpi-cards');
    if (!container) return;
    container.textContent = 'Loading KPIs...';
    const selected = getSelectedFiltersOrDefault();

    // Prefer the detailed injury publication CSV which contains bed days and died cases
    const csvPath = 'assets/data/injurypublication.csv';
    try {
        // Use d3.csv if available for robust CSV parsing
        let rows;
        if (window.d3 && typeof d3.csv === 'function') {
            rows = await d3.csv(csvPath);
        } else {
            const res = await fetch(csvPath);
            if (!res.ok) throw new Error('CSV not found');
            const txt = await res.text();
            const lines = txt.trim().split(/\r?\n/);
            const headers = lines.shift().replace(/^"|"$/g, '').split(/","|",\"|\",/).map(h=>h.replace(/^"|"$/g,''));
            rows = lines.map(l => {
                // simple split on comma inside quotes
                const parts = l.split(/",\"|","|",\"/);
                const obj = {};
                headers.forEach((h,i)=> obj[h] = parts[i] ? parts[i].replace(/^"|"$/g,'') : '');
                return obj;
            });
        }

        // Filter to year 2019, Cause of injury === 'Traffic', and the selected filters
        const filtered = rows.filter(d => {
            const year = (d['Calendar year'] || d['Calendar Year'] || d.Calendar_year || d.Calendar).toString().trim();
            const cause = (d['Cause of injury'] || d['Cause'] || '').toString().trim();
            const sex = (d['Sex'] || d.Sex || '').toString().trim();
            const ageGroup = (d['Age group'] || d.Age_group || d.AgeGroup || '').toString().trim();
            const roadUser = (d['Road user'] || d.Road_user || d.RoadUser || '').toString().trim();
            if (year !== '2019' || cause !== 'Traffic') return false;
            if (selected.sex !== 'All' && sex !== selected.sex) return false;
            if (selected.ageGroup !== 'All' && ageGroup !== selected.ageGroup) return false;
            if (selected.roadUser !== 'All' && roadUser !== selected.roadUser) return false;
            return true;
        });

        // Sum KPIs
        let totalHospitalisations = 0;
        let totalDied = 0;
        let totalBedDays = 0;
        filtered.forEach(d => {
            const hosp = Number((d['Hospitalisations'] || d.Hospitalisations || d['Count of cases'] || d['Hospitalisations']).toString().replace(/[^0-9.-]/g, '')) || 0;
            const died = Number((d['Died_cases'] || d.Died_cases || d.Died || d['Died cases']).toString().replace(/[^0-9.-]/g, '')) || 0;
            const bed = Number((d['Bed days'] || d.Bed_days || d['Bed days']).toString().replace(/[^0-9.-]/g, '')) || 0;
            totalHospitalisations += hosp;
            totalDied += died;
            totalBedDays += bed;
        });

        const avgLos = totalHospitalisations > 0 ? (totalBedDays / totalHospitalisations) : 0;

        // Render cards
        container.innerHTML = '';
        const filterLabel = [selected.sex, selected.ageGroup !== 'All' ? selected.ageGroup : null, selected.roadUser !== 'All' ? selected.roadUser : null]
            .filter(Boolean)
            .join(', ');

        const cards = [
            { label: `Total Cases (${filterLabel})`, value: totalHospitalisations },
            { label: `Total Died Cases (${filterLabel})`, value: totalDied },
            { label: `Avg Length of Stay (Days) (${filterLabel})`, value: Number(avgLos.toFixed(1)) }
        ];

        cards.forEach(c => {
            const card = document.createElement('div');
            card.className = 'kpi-card';
            card.setAttribute('role', 'listitem');
            const label = document.createElement('p');
            label.className = 'kpi-label';
            label.textContent = c.label;
            const number = document.createElement('p');
            number.className = 'kpi-number';
            number.textContent = typeof c.value === 'number' ? (Number.isInteger(c.value) ? c.value.toLocaleString() : c.value.toLocaleString(undefined, {maximumFractionDigits:1})) : c.value;
            card.appendChild(label);
            card.appendChild(number);
            container.appendChild(card);
        });

        const selectedSex = selected.sex;
        if (filtered.length === 0) {
            const note = document.createElement('p');
            note.style.fontSize = '0.9rem';
            note.style.color = '#7f8c8d';
            note.textContent = `No traffic records found for 2019 ${selectedSex} data.`;
            container.appendChild(note);
        }
    } catch (err) {
        console.warn('Failed to parse injurypublication.csv, falling back to summary file:', err);
        // Fallback: try to load chart1_kpi_summary.txt (existing simple summary)
        try {
            const res = await fetch('assets/data/chart1_kpi_summary.txt');
            if (!res.ok) throw new Error('Summary not found');
            const txt = await res.text();
            const lines = txt.trim().split(/\r?\n/);
            container.innerHTML = '';
            for (let i = 1; i < lines.length; i++) {
                const line = lines[i].trim();
                if (!line) continue;
                const parts = line.split(',');
                const value = parts.pop();
                const key = parts.join(',');
                const num = Number(value);
                const display = Number.isFinite(num) ? (Number.isInteger(num) ? num.toLocaleString() : num.toLocaleString(undefined, {maximumFractionDigits:2})) : value;
                const card = document.createElement('div');
                card.className = 'kpi-card';
                const label = document.createElement('p');
                label.className = 'kpi-label';
                label.textContent = key;
                const number = document.createElement('p');
                number.className = 'kpi-number';
                number.textContent = display;
                card.appendChild(label);
                card.appendChild(number);
                container.appendChild(card);
            }
        } catch (err2) {
            console.error('Failed to load fallback KPI data:', err2);
            container.textContent = 'Failed to load KPI data.';
        }
    }
}

// Run on DOMContentLoaded to ensure container exists
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadKpis);
} else {
    loadKpis();
}

document.addEventListener('dashboard-filter-changed', loadKpis);
