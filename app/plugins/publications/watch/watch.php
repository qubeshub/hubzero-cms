<?php
/**
 * @package    hubzero-cms
 * @copyright  Copyright (c) 2005-2020 The Regents of the University of California.
 * @license    http://opensource.org/licenses/MIT MIT
 */

// No direct access
defined('_HZEXEC_') or die();

/**
 * Display Watch feature on publication page
 */
class plgPublicationsWatch extends \Hubzero\Plugin\Plugin
{
	/**
	 * Affects constructor behavior. If true, language files will be loaded automatically.
	 *
	 * @var  boolean
	 */
	protected $_autoloadLanguage = true;

	/**
	 * Return the alias and name for this category of content
	 *
	 * @param   object  $publication  Current publication
	 * @return  array
	 */
	public function &onPublicationAreas($publication, $version = 'default', $extended = true)
	{
		$areas = array();

		if ($publication->_category->_params->get('plg_watch'))
		{
			$areas['watch'] = Lang::txt('PLG_PUBLICATION_WATCH');
		}

		return $areas;
	}

	/**
	 * Return data on a resource view (this will be some form of HTML)
	 *
	 * @param   object   $publication  Current publication
	 * @param   string   $option       Name of the component
	 * @param   array    $areas        Active area(s)
	 * @param   string   $rtrn         Data to be returned
	 * @param   string   $version      Version name
	 * @param   boolean  $extended     Whether or not to show panel
	 * @return  array
	 */
	public function onPublication($publication, $option, $areas, $rtrn='all', $version = 'default', $extended = true)
	{
		$arr = array(
			'html'    => '',
			'metadata'=> '',
			'name'    => 'watch'
		);

		if (is_array($areas)) {
			// Check if our area is in the array of areas we want to return results for
			if (!array_intersect($areas, $this->onPublicationAreas($publication))
		 	&& !array_intersect($areas, array_keys($this->onPublicationAreas($publication))))
			{
				$rtrn = 'metadata';
			}
		}

		if (!$publication->_category->_params->get('plg_watch'))
		{
			return $arr;
		}

		$this->publication = $publication;
		$arr['metadata'] = $this->_status();

		if ($rtrn != 'metadata') {
			$this->action = strtolower(Request::getWord('action', ''));
			switch ($this->action)
			{
				case 'subscribe':
				case 'unsubscribe':
					$arr['html'] = $this->_subscribe();
				break;
			}
		}

		return $arr;
	}

	/**
	 * Build the (unrouted) link for an action
	 *
	 * A publication owned by a group is shown on the group's publications page. There
	 * "active" is already taken by the group's own tab, so ours goes in "tab_active".
	 *
	 * @param   string   $action   subscribe or unsubscribe
	 * @param   integer  $confirm
	 * @return  string
	 */
	private function _link($action, $confirm = 1)
	{
		$base = $this->publication->link('version');
		$tab  = strpos($base, 'active=publications') === false ? 'active' : 'tab_active';

		return $base . '&' . $tab . '=watch&confirm=' . (int) $confirm . '&action=' . $action;
	}

	/**
	 * Show subscription status
	 *
	 * @return  string  HTML
	 */
	private function _status()
	{
		$watching = \Hubzero\Item\Watch::all()
			->whereEquals('item_id', (int)$this->publication->get('id'))
			->whereEquals('item_type', (string)'publication')
			->total();

		// Instantiate a view
		$view = $this->view('default', 'index')
			->set('publication', $this->publication)
			->set('link', $this->_link(''))
			->set('watching', $watching)
			->set('watched', \Hubzero\Item\Watch::isWatching(
				$this->publication->get('id'),
				'publication',
				User::get('id')
			));

		// Return the output
		return $view->loadTemplate();
	}

	/**
	 * Subscribe
	 *
	 * @return  string  HTML
	 */
	private function _subscribe()
	{
		// Incoming
		$confirm = Request::getInt('confirm', 0);
		$email   = Request::getString('email', '');
		$url = Route::url($this->publication->link());
		// Login required
		if (User::isGuest() || !$this->publication->exists())
		{
			$subscribeUrl = Route::url($this->_link($this->action, $confirm), false);
			$loginUrl = Route::url('index.php?option=com_users&view=login&return=' . base64_encode($subscribeUrl));
			App::redirect(
				$loginUrl
			);
		}

		// Save subscription
		if (!$confirm)
		{
			return;
		}

		// A link followed from an email, or the return from logging in,
		// arrives as a GET: ask for the change to be confirmed with a POST
		if (Request::method() !== 'POST')
		{
			$view = $this->view('confirm', 'index')
				->set('publication', $this->publication)
				->set('link', $this->_link($this->action))
				->set('action', $this->action)
				->set('email', $email);

			return $view->loadTemplate();
		}

		Request::checkToken();

		$watch = \Hubzero\Item\Watch::oneByScope(
			$this->publication->get('id'),
			'publication',
			User::get('id'),
			$email
		);

		if ($this->action == 'unsubscribe' && !$watch->get('id'))
		{
			App::redirect(
				$url,
				Lang::txt('PLG_PUBLICATIONS_WATCH_FAIL_UNSUBSCRIBE'),
				'error'
			);
		}

		$watch->set('item_id', $this->publication->get('id'));
		$watch->set('item_type', 'publication');
		$watch->set('created_by', User::get('id'));
		$watch->set('state', ($this->action == 'subscribe' ? 1 : 2));
		$watch->save();

		if ($err = $watch->getError())
		{
			App::redirect(
				$url,
				$err,
				'error'
			);
		}

		// Log the activity
		Event::trigger('system.logActivity', [
			'activity' => [
				'action'      => $this->action . 'd',
				'scope'       => 'publication',
				'scope_id'    => $this->publication->get('id'),
				'description' => Lang::txt('PLG_PUBLICATIONS_WATCH_' . strtoupper($this->action) . 'D', '<a href="' . $url . '">' . htmlspecialchars((string) ($this->publication->get('title')), ENT_QUOTES, 'UTF-8') . '</a>'),
				'details'     => array(
					'title' => $this->publication->get('title'),
					'url'   => $url
				)
			],
			'recipients' => [User::get('id')]
		]);

		// Redirect back to the publication
		$msg = $this->action == 'subscribe'
			? Lang::txt('PLG_PUBLICATIONS_WATCH_SUCCESS_SUBSCRIBED')
			: Lang::txt('PLG_PUBLICATIONS_WATCH_SUCCESS_UNSUBSCRIBED');

		App::redirect(
			$url,
			$msg
		);
	}

	/**
	 * Notify subscribers of new activity
	 *
	 * @param   object  $publication  Publication model
	 * @param   string  $activity
	 * @return  void
	 */
	public function onWatch($publication, $activity = 'newversion')
	{
		$this->publication = $publication;

		// Get subscribers
		$subscribers = \Hubzero\Item\Watch::all()
			->whereEquals('item_type', 'publication')
			->whereEquals('item_id', $publication->get('id'))
			->whereEquals('state', 1)
			->rows();

		// Determine message and url
		switch ($activity)
		{
			case 'newversion':
				$message = Lang::txt('PLG_PUBLICATIONS_WATCH_MESSAGE_NEWVERSION');
				$subject = Lang::txt('PLG_PUBLICATIONS_WATCH_PUBLICATIONS') . ': ' . Lang::txt('PLG_PUBLICATIONS_WATCH_SUBJECT_EMAIL');
				$url = Route::url($this->publication->link('version'));
			break;
		}

		// Do we have subscribers?
		if (!empty($message) && count($subscribers) > 0)
		{
			foreach ($subscribers as $subscriber)
			{
				// Check that user wants to receive update on specific activity
				// TBD

				// Send message
				if ($subscriber->email)
				{
					$this->_sendEmail($subscriber, $message, $subject, $url);
				}
			}
		}

		return;
	}

	/**
	 * Handles the actual sending of emails
	 *
	 * @param   object  $subscriber
	 * @param   string  $message
	 * @param   string  $subject
	 * @param   string  $url
	 * @return  bool
	 */
	private function _sendEmail($subscriber, $message, $subject, $url)
	{
		$eview = new \Hubzero\Mail\View(array(
			'base_path' => PATH_APP . DS . 'components' . DS . 'com_publications' . DS . 'site',
			'name'   => 'emails',
			'layout' => 'watch_plain'
		));
		$eview->delimiter   = '~!~!~!~!~!~!~!~!~!~!';
		$eview->message     = $message;
		$eview->subject     = $subject;
		$eview->publication = $this->publication;
		$eview->url         = $url;

		$name = Config::get('sitename') . ' ' . Lang::txt('PLG_PUBLICATIONS_WATCH_SUBSCRIBER');
		$email = $subscriber->email;

		// Not escaped, as the plain text message uses this too. The router decodes
		// query values, so the address is appended afterwards
		$link = Route::url($this->_link('unsubscribe'), false);
		$eview->unsubscribeLink = $link . (strstr($link, '?') ? '&' : '?') . 'email=' . urlencode($email);

		// Get profile information
		if ($subscriber->created_by)
		{
			$user  = User::getInstance($subscriber->created_by);
			$name  = $user ? $user->get('name') : $name;
			$email = $user ? $user->get('email') : $email;
		}

		$plain = $eview->loadTemplate(false);
		$plain = str_replace("\n", "\r\n", $plain);

		// HTML
		$eview->setLayout('watch_html');

		$html = $eview->loadTemplate();
		$html = str_replace("\n", "\r\n", $html);

		if (empty($email))
		{
			return false;
		}

		// Build message
		$message = new \Hubzero\Mail\Message();
		$message->setSubject($subject)
				->addFrom(Config::get('mailfrom'), Config::get('sitename'))
				->addTo($email, $name)
				->addHeader('X-Component', 'com_publications')
				->addHeader('X-Component-Object', 'publications_watch_email');

		$message->addPart($plain, 'text/plain');
		$message->addPart($html, 'text/html');

		// Send mail
		if (!$message->send())
		{
			$this->setError('Failed to mail %s', $email);

			return false;
		}

		return true;
	}
}
