document.addEventListener("DOMContentLoaded", function() {
    const dataPath = "assets/data/2019_Hospitalization_data.csv";
    const panel = d3.select("#panel-top5-road-users");

    function getSelectedFiltersOrDefault() {
        return typeof getSelectedFilters === 'function' ? getSelectedFilters() : { sex: 'Male', ageGroup: 'All', roadUser: 'All' };
    }

    function getColorForSex(sex) {
        return sex === 'Female' ? '#E69F00' : '#2B8CBE';
    }

    function clearTop5() {
        panel.selectAll('*').remove();
    }

    function drawTop5(data, selected) {
        clearTop5();
        const selectedSex = selected.sex;

        const filteredData = data.filter(d =>
            d["Cause of injury"] === "Traffic" &&
            (selectedSex === 'All' || d.Sex === selectedSex) &&
            (selected.ageGroup === 'All' || d["Age group"] === selected.ageGroup) &&
            (selected.roadUser === 'All' || d["Road user"] === selected.roadUser)
        );

        const overallAgg = d3.rollup(filteredData,
            v => d3.sum(v, d => +d.Hospitalisations),
            d => d["Road user"]
        );
        const topRoadUsers = Array.from(overallAgg, ([roadUser, value]) => ({ roadUser, value }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 5)
            .map(d => d.roadUser);

        const subgroups = selectedSex === 'All' ? ['Male', 'Female'] : [selectedSex];

        const roadUsersData = topRoadUsers.map(roadUser => {
            const groupData = filteredData.filter(d => d["Road user"] === roadUser);
            const obj = { roadUser };
            subgroups.forEach(sex => {
                obj[sex] = d3.sum(groupData.filter(d => d.Sex === sex), d => +d.Hospitalisations);
            });
            return obj;
        });

        const margin = { top: 50, right: 20, bottom: 60, left: 180 };
        const width = 800 - margin.left - margin.right;
        const height = 450 - margin.top - margin.bottom;

        const svg = panel
            .append("svg")
            .attr("viewBox", `0 0 ${width + margin.left + margin.right} ${height + margin.top + margin.bottom}`)
            .attr("preserveAspectRatio", "xMidYMid meet")
            .style("width", "100%")
            .style("height", "auto")
            .attr("role", "img")
            .attr("aria-label", `Top 5 road users for ${selectedSex} traffic hospitalisations in 2019`)
            .append("g")
            .attr("transform", `translate(${margin.left},${margin.top})`);

        const y = d3.scaleBand()
            .domain(topRoadUsers)
            .range([0, height])
            .padding(0.2);

        const ySubgroup = d3.scaleBand()
            .domain(subgroups)
            .range([0, y.bandwidth()])
            .padding(0.05);

        const xMax = d3.max(roadUsersData, d => d3.max(subgroups, key => d[key])) || 0;
        const x = d3.scaleLinear()
            .domain([0, xMax])
            .nice()
            .range([0, width]);

        svg.append("g")
            .call(d3.axisLeft(y));

        svg.append("g")
            .attr("transform", `translate(0,${height})`)
            .call(d3.axisBottom(x));

        svg.append("text")
            .attr("text-anchor", "middle")
            .attr("x", width / 2)
            .attr("y", height + margin.bottom - 15)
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
            .text(`Top 5 Highest Admission Group by Road User (${selectedSex})`);

        svg.append("g")
            .selectAll("g")
            .data(roadUsersData)
            .join("g")
            .attr("transform", d => `translate(0,${y(d.roadUser)})`)
            .selectAll("rect")
            .data(d => subgroups.map(key => ({key, value: d[key], roadUser: d.roadUser})))
            .join("rect")
            .attr("y", d => ySubgroup(d.key))
            .attr("x", 0)
            .attr("height", ySubgroup.bandwidth())
            .attr("width", d => x(d.value))
            .attr("fill", d => getColorForSex(d.key))
            .on("mouseover", function(event, d) {
                d3.select(this).attr("opacity", 0.7);
                const currentTooltip = d3.select(".tooltip");
                currentTooltip.transition().duration(200).style("opacity", .9);
                currentTooltip.html(`Road User: ${d.roadUser}<br/>Gender: ${d.key}<br/>Cases: ${d.value}`)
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
                .attr("transform", `translate(${width - 80}, ${height - 50})`);
                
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

        if (roadUsersData.every(d => subgroups.every(key => d[key] === 0))) {
            svg.append("text")
                .attr("x", width / 2)
                .attr("y", height / 2)
                .attr("text-anchor", "middle")
                .style("font-family", "sans-serif")
                .style("font-size", "14px")
                .style("fill", "#7f8c8d")
                .text(`No ${selectedSex} traffic road-user data available.`);
        }
    }

    d3.csv(dataPath).then(function(data) {
        const selected = getSelectedFiltersOrDefault();
        drawTop5(data, selected);

        document.addEventListener('dashboard-filter-changed', function(event) {
            drawTop5(data, event.detail);
        });
    }).catch(function(error) {
        console.error("Error loading or processing data:", error);
    });
});
