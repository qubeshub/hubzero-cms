<?php
/**
 * @package    hubzero-cms
 * @copyright  Copyright (c) 2005-2020 The Regents of the University of California.
 * @license    http://opensource.org/licenses/MIT MIT
 */

// No direct access
defined('_HZEXEC_') or die();

// Item::layout() only looks for layouts in the plugin's own directory, so it never
// finds our default_publication.php and sends publications here instead.
if ($this->row->item()->type() == 'publication')
{
	include __DIR__ . '/default_publication.php';
}
else
{
	include PATH_CORE . '/plugins/members/collections/views/post/tmpl/default_link.php';
}
