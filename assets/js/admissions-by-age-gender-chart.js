document.addEventListener("DOMContentLoaded", function() {
    const dataPath = "assets/data/2019_Hospitalization_data.csv";
    const ageGroups = ['17-25', '26-39', '40-64', '65-74', '75+'];
    const panel = d3.select("#panel-admissions-bar");

    const tooltip = d3.select("body").append("div")
        .attr("class", "tooltip")
        .style("opacity", 0)
        .style("position", "absolute")
        .style("background-color", "#333")
        .style("color", "#fff")
        .style("border-radius", "4px")
        .style("padding", "8px")
        .style("font-size", "12px")
        .style("pointer-events", "none")
        .style("box-shadow", "0 2px 5px rgba(0,0,0,0.3)")
        .style("z-index", "1000");

    function getSelectedFiltersOrDefault() {
        return typeof getSelectedFilters === 'function' ? getSelectedFilters() : { sex: 'Male', ageGroup: 'All', roadUser: 'All' };
    }

    function getColorForSex(sex) {
        return sex === 'Female' ? '#E69F00' : '#2B8CBE';
    }

    function clearAdmissions() {
        panel.selectAll('*').remove();
    }

    function drawAdmissions(data, selected) {
        clearAdmissions();
        const selectedSex = selected.sex;

        const filteredData = data.filter(d =>
            d["Cause of injury"] === "Traffic" &&
            (selectedSex === 'All' || d.Sex === selectedSex) &&
            (selected.ageGroup === 'All' || d["Age group"] === selected.ageGroup) &&
            (selected.roadUser === 'All' || d["Road user"] === selected.roadUser)
        );

        const subgroups = selectedSex === 'All' ? ['Male', 'Female'] : [selectedSex];

        const chartData = ageGroups.map(age => {
            const groupData = filteredData.filter(d => d["Age group"] === age);
            const obj = { age };
            subgroups.forEach(sex => {
                obj[sex] = d3.sum(groupData.filter(d => d.Sex === sex), d => +d.Hospitalisations);
            });
            return obj;
        });

        const margin = { top: 50, right: 20, bottom: 60, left: 80 };
        const width = 800 - margin.left - margin.right;
        const height = 450 - margin.top - margin.bottom;

        const svg = panel
            .append("svg")
            .attr("viewBox", `0 0 ${width + margin.left + margin.right} ${height + margin.top + margin.bottom}`)
            .attr("preserveAspectRatio", "xMidYMid meet")
            .style("width", "100%")
            .style("height", "auto")
            .attr("role", "img")
            .attr("aria-label", `Admissions by age group for ${selectedSex} traffic hospitalisations in 2019`)
            .append("g")
            .attr("transform", `translate(${margin.left},${margin.top})`);

        const x = d3.scaleBand()
            .domain(ageGroups)
            .range([0, width])
            .padding(0.2);

        const xSubgroup = d3.scaleBand()
            .domain(subgroups)
            .range([0, x.bandwidth()])
            .padding(0.05);

        const yMax = d3.max(chartData, d => d3.max(subgroups, key => d[key])) || 0;
        const y = d3.scaleLinear()
            .domain([0, yMax])
            .nice()
            .range([height, 0]);

        svg.append("g")
            .attr("transform", `translate(0,${height})`)
            .call(d3.axisBottom(x));

        svg.append("text")
            .attr("text-anchor", "middle")
            .attr("x", width / 2)
            .attr("y", height + margin.bottom - 15)
            .text("Age Group")
            .style("font-family", "sans-serif")
            .style("font-size", "14px");

        svg.append("g")
            .call(d3.axisLeft(y));

        svg.append("text")
            .attr("text-anchor", "middle")
            .attr("transform", "rotate(-90)")
            .attr("y", -margin.left + 25)
            .attr("x", -height / 2)
            .text("Hospitalisations")
            .style("font-family", "sans-serif")
            .style("font-size", "14px");

        svg.append("text")
            .attr("x", width / 2)
            .attr("y", -20)
            .attr("text-anchor", "middle")
            .style("font-size", "18px")
            .style("font-weight", "bold")
            .style("font-family", "sans-serif")
            .text(`Australian Traffic Admissions by Age Group (${selectedSex})`);

        svg.append("g")
            .selectAll("g")
            .data(chartData)
            .join("g")
            .attr("transform", d => `translate(${x(d.age)},0)`)
            .selectAll("rect")
            .data(d => subgroups.map(key => ({key, value: d[key], age: d.age})))
            .join("rect")
            .attr("x", d => xSubgroup(d.key))
            .attr("y", d => y(d.value))
            .attr("width", xSubgroup.bandwidth())
            .attr("height", d => height - y(d.value))
            .attr("fill", d => getColorForSex(d.key))
            .on("mouseover", function(event, d) {
                d3.select(this).attr("opacity", 0.7);
                const currentTooltip = d3.select(".tooltip");
                currentTooltip.transition().duration(200).style("opacity", .9);
                currentTooltip.html(`Age Group: ${d.age}<br/>Gender: ${d.key}<br/>Cases: ${d.value}`)
                    .style("left", (event.pageX + 10) + "px")
                    .style("top", (event.pageY - 28) + "px");
            })
            .on("mousemove", function(event) {
                d3.select(".tooltip").style("left", (event.pageX + 10) + "px")
                       .style("top", (event.pageY - 28) + "px");
            })
            .on("mouseout", function(event, d) {
                d3.select(this).attr("opacity", 1);
                d3.select(".tooltip").transition().duration(500).style("opacity", 0);
            });

        if (selectedSex === 'All') {
            const legend = svg.append("g")
                .attr("transform", `translate(${width - 80}, 0)`);
                
            subgroups.forEach((sex, i) => {
                const legendRow = legend.append("g")
                    .attr("transform", `translate(0, ${i * 20})`);
                    
                legendRow.append("rect")
                    .attr("width", 10)
                    .attr("height", 10)
                    .attr("fill", getColorForSex(sex));
                    
                legendRow.append("text")
                    .attr("x", 20)
                    .attr("y", 10)
                    .attr("text-anchor", "start")
                    .style("font-family", "sans-serif")
                    .style("font-size", "12px")
                    .text(sex);
            });
        }

        if (chartData.every(d => subgroups.every(key => d[key] === 0))) {
            svg.append("text")
                .attr("x", width / 2)
                .attr("y", height / 2)
                .attr("text-anchor", "middle")
                .style("font-family", "sans-serif")
                .style("font-size", "14px")
                .style("fill", "#7f8c8d")
                .text(`No ${selectedSex} traffic admissions data available.`);
        }
    }

    d3.csv(dataPath).then(function(data) {
        const selected = getSelectedFiltersOrDefault();
        drawAdmissions(data, selected);

        document.addEventListener('dashboard-filter-changed', function(event) {
            drawAdmissions(data, event.detail);
        });
    }).catch(function(error) {
        console.error("Error loading or processing data:", error);
    });
});
