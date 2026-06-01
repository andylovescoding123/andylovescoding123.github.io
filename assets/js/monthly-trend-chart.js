document.addEventListener("DOMContentLoaded", function() {
    const dataPath = "assets/data/2019_Hospitalization_data.csv";
    const monthOrder = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const panel = d3.select("#panel-trend-line");

    function getSelectedFiltersOrDefault() {
        return typeof getSelectedFilters === 'function' ? getSelectedFilters() : { sex: 'All', ageGroup: 'All', roadUser: 'All' };
    }

    function clearTrend() {
        panel.selectAll('*').remove();
    }

    function drawTrend(data, selected) {
        clearTrend();
        const selectedSex = selected.sex;

        const filteredData = data.filter(d => {
            const cause = d["Cause of injury"];
            const month = d["Month"];
            const sex = d.Sex;
            const ageGroup = d["Age group"];
            const roadUser = d["Road user"];
            if (cause !== "Traffic") return false;
            if (selectedSex !== 'All' && sex !== selectedSex) return false;
            if (selected.ageGroup !== 'All' && ageGroup !== selected.ageGroup) return false;
            if (selected.roadUser !== 'All' && roadUser !== selected.roadUser) return false;
            return true;
        });
        const aggregated = d3.rollup(filteredData,
            v => d3.sum(v, d => +d.Hospitalisations),
            d => d.Month
        );
        const monthlyData = Array.from(aggregated, ([month, hospitalisations]) => ({ month, hospitalisations }))
            .sort((a, b) => monthOrder.indexOf(a.month) - monthOrder.indexOf(b.month));

        const maxHospitalisations = d3.max(monthlyData, d => d.hospitalisations) || 0;
        const margin = { top: 50, right: 30, bottom: 60, left: 80 };
        const width = 800 - margin.left - margin.right;
        const height = 450 - margin.top - margin.bottom;

        const svg = panel
            .append("svg")
            .attr("viewBox", `0 0 ${width + margin.left + margin.right} ${height + margin.top + margin.bottom}`)
            .attr("preserveAspectRatio", "xMidYMid meet")
            .style("width", "100%")
            .style("height", "auto")
            .attr("role", "img")
            .attr("aria-label", `Monthly traffic hospitalisations for ${selectedSex} in 2019`)
            .append("g")
            .attr("transform", `translate(${margin.left},${margin.top})`);

        const x = d3.scalePoint()
            .domain(monthOrder)
            .range([0, width])
            .padding(0.5);

        svg.append("g")
            .attr("transform", `translate(0,${height})`)
            .call(d3.axisBottom(x));

        svg.append("text")
            .attr("text-anchor", "middle")
            .attr("x", width / 2)
            .attr("y", height + margin.bottom - 15)
            .text("Month")
            .style("font-family", "sans-serif")
            .style("font-size", "14px");

        const y = d3.scaleLinear()
            .domain([0, maxHospitalisations])
            .range([height, 0])
            .nice();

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
            .text(`Monthly Traffic Hospitalisations in 2019 (${selectedSex})`);

        const lineGenerator = d3.line()
            .x(d => x(d.month))
            .y(d => y(d.hospitalisations));

        const seriesColor = selectedSex === 'Female' ? '#E69F00' : (selectedSex === 'Male' ? '#2B8CBE' : '#4DAF4A');

        svg.append("path")
            .datum(monthlyData)
            .attr("fill", "none")
            .attr("stroke", seriesColor)
            .attr("stroke-width", 2)
            .attr("d", lineGenerator);

        svg.selectAll(".dot")
            .data(monthlyData)
            .enter()
            .append("circle")
            .attr("class", "dot")
            .attr("cx", d => x(d.month))
            .attr("cy", d => y(d.hospitalisations))
            .attr("r", 4)
            .attr("fill", seriesColor)
            .on("mouseover", function(event, d) {
                d3.select(this).attr("r", 7).attr("fill", "#ff5722");
                const currentTooltip = d3.select(".tooltip");
                currentTooltip.transition().duration(200).style("opacity", .9);
                currentTooltip.html(`Month: ${d.month}<br/>Gender: ${selectedSex}<br/>Cases: ${d.hospitalisations}`)
                    .style("left", (event.pageX + 10) + "px")
                    .style("top", (event.pageY - 28) + "px");
            })
            .on("mousemove", function(event) {
                d3.select(".tooltip").style("left", (event.pageX + 10) + "px")
                       .style("top", (event.pageY - 28) + "px");
            })
            .on("mouseout", function(event, d) {
                d3.select(this).attr("r", 4).attr("fill", seriesColor);
                d3.select(".tooltip").transition().duration(500).style("opacity", 0);
            });

        svg.append("text")
            .attr("x", width - 10)
            .attr("y", 0)
            .attr("text-anchor", "end")
            .style("font-family", "sans-serif")
            .style("font-size", "12px")
            .text(selectedSex);

        d3.select("#data-status").remove();
    }

    d3.csv(dataPath).then(function(data) {
        const selected = getSelectedFiltersOrDefault();
        drawTrend(data, selected);

        document.addEventListener('dashboard-filter-changed', function(event) {
            drawTrend(data, event.detail);
        });
    }).catch(function(error) {
        console.error("Error loading the data: ", error);
        d3.select("#data-status").text("Error loading data.");
    });
});
