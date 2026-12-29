/**
 * @package    hubzero-cms
 * @copyright  Copyright 2005-2019 HUBzero Foundation, LLC.
 * @license    http://opensource.org/licenses/MIT MIT
 */

//-----------------------------------------------------------
//  Ensure we have our namespace
//-----------------------------------------------------------
if (!HUB) {
	var HUB = {};
}

if (!jq) {
	var jq = $;
}

String.prototype.nohtml = function () {
	return this + (this.indexOf('?') == -1 ? '?' : '&') + 'no_html=1';
};

// Based on app/templates/bmc/js/hub.js (not loaded within supergroups)
(function(TPL, $, undefined) {
	/**
	 * Render messages send via JSON
	 *
	 * @param   object  messages  JavaScript object containing the messages to render
	 * @return  void
	 */
	TPL.renderMessages = function(messages, success_duration = 4000, $container = $('#fancybox-message-container')) {
		messages = (Array.isArray(messages) ? messages : [messages]);
		var messages = ['error', 'success', 'info', 'warning']
			.map(function(type) { return {type: type, messages: messages.filter(msg => msg.type == type)} });

		var $dl = ($container.children('dl').length ?
					$container.children('dl') :
					$('<dl>')
						.attr('id', 'system-message')
						.attr('role', 'alert')
						.appendTo($container));
	
		$.each(messages, function (ind, item) {
			// Add descriptor
			if ($dl.children('dt.' + item['type']).length) {
				var $list = $dl.children('dd.' + item['type']).children('ul');
			} else if (item['messages'].length) {
				$('<dt>')
					.addClass(item['type'])
					.html(item['type'].charAt(0).toUpperCase() + item['type'].slice(1))
					.appendTo($dl);
				var $dd = $('<dd>')
					.addClass(item['type'])
					.addClass('message')
					.attr('data-duration', (item['type'] == 'success' ? success_duration : Infinity))
					.appendTo($dl);
				var $list = $('<ul>').appendTo($dd);
			}

			$.each(item['messages'], function (ind, item) {
				$('<li>')
					.html(item['message'])
					.appendTo($list);
			});
		});
	
		$(document).trigger('renderMessages');
	};

	/**
	 * Remove messages
	 *
	 * @return  void
	 */
	TPL.removeMessages = function($container = $('#fancybox-message-container')) {
		$container.children('dl').remove();
	}

	/**
	 * Set message durations (click to close for most; success messages fade away)
	 */
	TPL.setMessageDurations = function($container = $('#fancybox-message-container')) {
		if ($container.children('dl').children().length) {
			$container.find('dd').each(function(i, el) {
				var duration = $(el).data('duration');
				if (!duration) {
					// Set to defaults
					duration = ($(el).hasClass('success') ? 4000 : Infinity);
				}
				if (duration === Infinity) {
					$('<button>')
					.addClass('close')
					.appendTo($(el));
				} else {
					var tm = Math.max(($(el).text().length * 10) + 500, duration);
					clearTimeout($(el).data('fade'));
					$(el).data('fade', setTimeout(function() {
						$(el).removeData('fade');
						$(el).fadeOut(500);
					}, tm));
					clearTimeout($(el).data('out'));
					$(el).data('out', setTimeout(function() {
						$(el).removeData('out');
						$(el).siblings('dt.success').remove();
						$(el).remove();
					}, tm+500));
				}
			});
		}
	}
}( window.TPL = window.TPL || {}, jQuery ));

HUB.template = TPL;

jQuery(document).ready(function(jq){
	var $ = jq;

	// group pane toggle
	$('#group a.toggle, #group-info .close').on('click', function(event) {
		event.preventDefault();

		$('#group-info').slideToggle('normal');
		$('#group-body').toggleClass('opened');
	});

	// Template
	HUB.template.body = $('body');

	// Slide "powered by" branding bar in and out of view
	HUB.template.menuWrap = $('.super-group-menu-wrap');
	HUB.template.brandingBar = $('.super-group-bar');
	var scrollTop = 0;
	var windowTop = 0;

	$(window).on('scroll', function () {
		var windowTop = $(this).scrollTop();

		if (windowTop > scrollTop) {
			scrollingDown = true;
		} else {
			scrollingDown = false;
		}
		scrollTop = windowTop;

		if ($(window).width() < 760) {
			if (scrollingDown) {
				HUB.template.brandingBar.removeClass('brand-out')
			} else {
				HUB.template.brandingBar.addClass('brand-out')
			}
		} else {
			HUB.template.brandingBar.addClass('brand-out')
		}
	})

	// Account panel
	HUB.template.accountLogin = $('.user-account-link:not(.loggedin)');
	HUB.template.accountTrigger = $('.user-account-link.loggedin');
	HUB.template.accountPanel = $('.account-details');
	HUB.template.accountCloseTrigger = HUB.template.accountPanel.find('.close');

	$(HUB.template.accountLogin).fancybox({
		type: 'ajax',
		tpl: {
			wrap:'<div class="fancybox-wrap"><div class="fancybox-skin"><div class="fancybox-outer"><div id="fancybox-message-container"></div><div id="sbox-content" class="fancybox-inner"></div></div></div></div>'
		},
		beforeLoad: function() {
			// Load some css and js files
			
			// Add login.css
			var link = document.createElement('link');
			link.setAttribute('id', 'login_css');
			link.setAttribute('rel', 'stylesheet');
			link.setAttribute('href', '/app/templates/bmc/html/com_users/login.css');
			document.head.appendChild(link);

			// Add register.css
			var link = document.createElement('link');
			link.setAttribute('id', 'register_css');
			link.setAttribute('rel', 'stylesheet');
			link.setAttribute('href', '/app/components/com_members/site/assets/css/register.css');
			document.head.appendChild(link);

			// Add register.js
			var link = document.createElement('script');
			link.setAttribute('id', 'register_js');
  			link.setAttribute('type', 'text/javascript');
  			link.setAttribute('src', '/app/components/com_members/site/assets/js/register.js');
			document.head.appendChild(link);

			// Add providers.css
			var link = document.createElement('link');
			link.setAttribute('id', 'providers_css');
			link.setAttribute('rel', 'stylesheet');
			link.setAttribute('href', '/core/components/com_login/site/assets/css/providers.css');
			document.head.appendChild(link);

			// Add google.css
			var link = document.createElement('link');
			link.setAttribute('id', 'google_css');
			link.setAttribute('rel', 'stylesheet');
			link.setAttribute('href', '/core/plugins/authentication/google/assets/css/google.css');
			document.head.appendChild(link);

			href = $(this).attr('href');
			$(this).attr('href', href.nohtml());
		},
		afterClose: function () {
			// Remove unnecessary css elements
			$('#login_css').remove();
			$('#register_css').remove();
			$('#register_js').remove();
			$('#providers_css').remove();
			$('#google_css').remove();
		}
	});

	// Join group pop-up. Joining is a posted form now, so a join link opens
	// the confirm page (open groups) or request form (restricted groups) here
	// instead of leaving the page. Logged-in users only: a guest's join link
	// would answer with a redirect to the login page.
	if (HUB.template.accountTrigger.length) {
		$('a[href]').filter(function() {
			return /\/groups\/[^\/?#]+\/join(?:[?#]|$)/.test(this.getAttribute('href'));
		}).fancybox({
			type: 'ajax',
			autoSize: false,
			width: 600,
			height: 'auto',
			tpl: {
				wrap:'<div class="fancybox-wrap"><div class="fancybox-skin"><div class="fancybox-outer"><div id="fancybox-message-container"></div><div id="sbox-content" class="fancybox-inner group-join"></div></div></div></div>'
			},
			beforeLoad: function() {
				this.href = this.href.nohtml();
			}
		});
	}

	$(document).on('click', '.fancybox-inner .fancybox-close-action', function(e) {
		e.preventDefault();
		$.fancybox.close(true);
	});

	// Handle link navigation (not in the join group pop-up, whose links -- the
	// group's restricted message, the editor toolbar -- should act normally)
	$(document).on('click', '.fancybox-inner:not(.group-join) a:not(.primary):not(.google):not(.new-pub)', function(e) {
		e.preventDefault();

		var target = $(this);
		// Need to add this back (only exists on new account page)
		if (this.innerHTML === "Log in here.") {
			// Add login.css
			var link = document.createElement('link');
			link.setAttribute('id', 'login_css');
			link.setAttribute('rel', 'stylesheet');
			link.setAttribute('href', '/app/templates/bmc/html/com_users/login.css');
			document.head.appendChild(link);
		}
		if (this.innerHTML !== "support" && this.innerHTML !== "Terms of Use") {
			// For most clicked links, render page in pop-up
			$.get($(this).attr('href').nohtml(), {}, function(response) {
				$('div#sbox-content').html(response);
				$.fancybox.update();
				
				// For new accounts, need to remove some css and load some JS
				if (target.hasClass('register')) {
					// This css clashes with new account page (can add back later)
					$('#login_css').remove();
					HUB.Register.initialize();
				}
			});
		} else {
			// Open a new window for support and terms of use pages
			window.open(this.href).focus();
		} 
	})
	.on('submit', '.fancybox-inner form:not(#commentform)', function(e) {
		e.preventDefault();

		// Send forms via AJAX - if successful, close pop-up
		var el = $(this);
		var formData = new FormData(this);
		var formEntries = Object.fromEntries(formData);
		$.ajax({
			method: 'POST',
			url: $(this).attr('action') ? $(this).attr('action').nohtml() : formEntries.ajax_url.nohtml(),
			data: formData,
			processData: false,
			contentType: false,
			dataType: "json",
			success: function(response, status, xhr) {
				console.log(response);
				if (response.error || !response.success) {
					message = { type: 'error', message: (response.error ? response.error : response.message) };
					HUB.template.renderMessages(message, Infinity, $container = $('#fancybox-message-container'));
				} else if (response.hasOwnProperty('redirect')) {
					$.fancybox.close(true);
					location.href = response.redirect;
				} else {
					$('div#sbox-content').html(response.message);
					$.fancybox.update();
				}
			},
			error: function(xhr, status, error) {
				console.log("Error!");
			}
		});
	});

	$(HUB.template.accountTrigger).on('click', function(e) {
		if(!(HUB.template.accountPanel.hasClass('open'))) {
			HUB.template.closeAllPanels();
			HUB.template.openAccountPanel();
		}
		else {
			HUB.template.closeAllPanels();
		}

		e.preventDefault();
	});

	$(HUB.template.accountCloseTrigger).on('click', function(e) {
		HUB.template.closeAllPanels();
		e.preventDefault();
	});

	HUB.template.openAccountPanel = function() {
		HUB.template.body.addClass('panel-open');
		HUB.template.accountPanel.addClass('open');
	};

	HUB.template.closeAccountPanel = function() {
		HUB.template.accountPanel.removeClass('open');
	};

	// Member dash
	HUB.template.dashTrigger = $('.subnav-membership > .toggle');
	HUB.template.dashPanel = $('.group-dash');
	HUB.template.dashCloseTrigger = HUB.template.dashPanel.find('.close');

	$(HUB.template.dashTrigger).on('click', function(e) {
		if(!(HUB.template.dashPanel.hasClass('open'))) {
			HUB.template.closeAllPanels();
			HUB.template.openDashPanel();
		}
		else {
			HUB.template.closeAllPanels();
		}

		e.preventDefault();
	});

	$(HUB.template.dashCloseTrigger).on('click', function(e) {
		HUB.template.closeAllPanels();
		e.preventDefault();
	});

	HUB.template.openDashPanel = function() {
		HUB.template.body.addClass('panel-open');
		HUB.template.dashPanel.addClass('open');
	};

	HUB.template.closeDashPanel = function() {
		HUB.template.dashPanel.removeClass('open');
	};

	// Minidash panel show/hide from hub.js
	HUB.template.componentButton = $('.component-button');
	
	HUB.template.showMinidash = function(minidashPanelActive) {
		minidashPanelActive.addClass('show');
	};

	HUB.template.hideMinidash = function(minidashPanelActive) {
		minidashPanelActive.removeClass('show');
	};

	if (HUB.template.componentButton.length > 0) {
		$(HUB.template.componentButton).on('click', function (event) {
			var minidashPanelActive = $(event.target).closest('.component-parent').find('.component-panel');
			console.log(minidashPanelActive)
			if (!minidashPanelActive.hasClass('show')) {
				HUB.template.showMinidash(minidashPanelActive);
			} else {
				HUB.template.hideMinidash(minidashPanelActive);
			}
		});
	}

	// Truncate links if greater than 2 lines
	HUB.template.groupMini = $('li.group-mini a')
	HUB.template.projectMini = $('li.pr-active a')

	$(HUB.template.groupMini).each(function() {
		if (this.outerHeight > 22) {
			$(this).addClass('truncate');
		} else {
			//do nothing
		}
	});

	$(HUB.template.projectMini).each(function() {

		if (this.outerHeight > 22) {
			$(this).addClass('truncate');
		} else {
			//do nothing
		}
	});

	// Escape button to the rescue for those who like to press it in a hope to close whatever is open
	$(document).keyup(function(e) {
		if(e.keyCode == 27) {
			HUB.template.closeAllPanels();
		}
	});

	HUB.template.closeAllPanels = function() {
		HUB.template.closeAccountPanel();
		HUB.template.closeDashPanel();
		HUB.template.body.removeClass('panel-open');
	};

	HUB.template.overlay = $('.hub-overlay');
	$(HUB.template.overlay).on('click', function(e) {
		HUB.template.closeAllPanels();
		e.preventDefault();
	});

	$(window).resize(function() {
		HUB.template.closeAllPanels();
	});

	HUB.template.setMessageDurations();
	$(document).on("renderMessages", function() {
		HUB.template.setMessageDurations();
	});

	$(document).on('click', 'dd.message button.close', function(el) {
		el.preventDefault();

		$(this).parent().prev().remove();
		$(this).parent().remove();
	});

	HUB.template.init = function() {
	};

	HUB.template.init();
});

// WCAG: title iframes injected by third-party embed scripts (e.g., embed.bsky.app)
(function() {
	function titleFromIframe(iframe) {
		if (iframe.getAttribute('title')) return;
		var src = iframe.getAttribute('src') || '';
		var label = 'Embedded content';
		if (src.indexOf('bsky.app') !== -1) label = 'Embedded Bluesky post';
		else if (src.indexOf('youtube') !== -1) label = 'YouTube video';
		else if (src.indexOf('vimeo') !== -1) label = 'Vimeo video';
		else if (src.indexOf('twitter.com') !== -1 || src.indexOf('x.com') !== -1) label = 'Tweet';
		else {
			try { var host = new URL(src, location.href).hostname; if (host) label = 'Embedded content from ' + host; } catch (e) {}
		}
		iframe.setAttribute('title', label);
	}
	function scanAll() {
		var ifs = document.getElementsByTagName('iframe');
		for (var i = 0; i < ifs.length; i++) titleFromIframe(ifs[i]);
	}
	if (typeof MutationObserver !== 'undefined') {
		var mo = new MutationObserver(function(muts) {
			muts.forEach(function(m) {
				if (m.addedNodes) {
					for (var i = 0; i < m.addedNodes.length; i++) {
						var n = m.addedNodes[i];
						if (n.tagName === 'IFRAME') titleFromIframe(n);
						else if (n.querySelectorAll) {
							var found = n.querySelectorAll('iframe');
							for (var j = 0; j < found.length; j++) titleFromIframe(found[j]);
						}
					}
				}
			});
		});
		mo.observe(document.documentElement, { childList: true, subtree: true });
	}
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', scanAll);
	} else {
		scanAll();
	}
})();
