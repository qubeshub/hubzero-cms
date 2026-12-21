/**
 * Publication usage charts
 *
 * Chart data is embedded by the plugin view in the `data-chart` attribute of
 * #usage-form. This script may run on a full page load or be re-run via
 * $.getScript() each time the usage tab is loaded by ajax, so event handlers
 * are namespaced and replaced rather than stacked.
 */
jQuery(document).ready(function () {
	var $ = window.jq || jQuery;

	var $form = $('#usage-form');
	if (!$form.length || !$.plot) {
		return;
	}

	var chart;
	try {
		chart = JSON.parse($form.attr('data-chart') || 'null');
	} catch (e) {
		chart = null;
	}
	if (!chart || !chart.views || !chart.views.data.length) {
		return;
	}

	var plots = {};

	var options = {
		series: {
			lines: {
				show: true,
				fill: false
			},
			points: { show: false },
			shadowSize: 0
		},
		grid: {
			color: 'rgba(0, 0, 0, 0.6)',
			borderWidth: 1,
			borderColor: 'transparent',
			hoverable: true,
			clickable: true
		},
		tooltip: true,
		tooltipOpts: {
			content: "%y %s in %x",
			shifts: {
				x: -60,
				y: 25
			},
			defaultTheme: false
		},
		legend: {
			show: false
		},
		xaxis: {
			mode: "time",
			tickDecimals: 0,
			tickFormatter: function (val, axis) {
				var d = new Date(val);
				return (d.getUTCMonth() + 1) + "/" + d.getUTCFullYear().toString().substr(2, 2);
			}
		},
		yaxis: {
			min: 0,
			tickFormatter: function (val, axis) {
				if (val > 1000) {
					val = (val / 1000) + ' K';
				}
				return val;
			}
		}
	};

	// Highlight the same month on every chart
	function highlightAll(index) {
		$.each(plots, function (key, plot) {
			plot.unhighlight();
			plot.highlight(0, index);
		});
	}

	function draw() {
		$.each(['views', 'downloads'], function (i, key) {
			var $el = $('#chart-' + key);

			// Flot throws on zero-sized (hidden) placeholders
			if (!$el.length || !chart[key] || !$el.width() || !$el.height()) {
				return;
			}

			plots[key] = $.plot($el, [chart[key]], options);
		});

		highlightAll(chart.views.data.length - 1);
	}

	$('#chart-views, #chart-downloads')
		.off('plotclick.pubusage')
		.on('plotclick.pubusage', function (event, pos, item) {
			if (item) {
				highlightAll(item.dataIndex);
			}
		});

	// Redraw on resize (debounced); handles the chart resizing that
	// jquery.flot.resize would otherwise do
	var timer;
	$(window)
		.off('resize.pubusage')
		.on('resize.pubusage', function () {
			clearTimeout(timer);
			timer = setTimeout(draw, 150);
		});

	draw();
});
